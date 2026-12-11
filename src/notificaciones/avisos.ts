import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Promocion, UsoDePromocion, Usuario } from '../tipos';
import { guardarCache, leerCache } from '../persistencia/cache';
import { leerComercios } from '../persistencia/cacheComercios';

const CANAL = 'avisos';
const CLAVE_VISTAS = 'promos_vistas';
const UN_DIA_MS = 24 * 60 * 60 * 1000;
let preparado = false;

/** Configura el canal (Android) y pide permiso. Devuelve true si se puede avisar. */
async function prepararAvisos(): Promise<boolean> {
  if (!preparado) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Avisos del directorio',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    preparado = true;
  }

  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  if (!actual.canAskAgain) return false;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

/**
 * Avisa de promos nuevas de comercios favoritos o de rubros de interés.
 * La primera vez sólo registra qué promos existen, sin avisar.
 */
export async function avisarPromosNuevas(
  promos: Promocion[],
  preferencias: Pick<Usuario, 'favoritos' | 'rubrosDeInteres'>
): Promise<void> {
  const guardadas = await leerCache<string[]>(CLAVE_VISTAS).catch(() => null);
  const primeraVez = guardadas === null;
  const vistas = new Set(guardadas?.valor ?? []);

  const nuevas = promos.filter((p) => !vistas.has(p.id));

  const todas = new Set([...vistas, ...promos.map((p) => p.id)]);
  await guardarCache(CLAVE_VISTAS, [...todas]).catch(() => {});

  if (primeraVez || nuevas.length === 0) return;

  const comercios = await leerComercios().catch(() => []);
  const rubroDe = new Map(comercios.map((c) => [c.id, c.rubroId] as [string, string]));

  const interesantes = nuevas.filter((p) => {
    if (preferencias.favoritos.includes(p.comercioId)) return true;
    const rubro = rubroDe.get(p.comercioId);
    return !!rubro && preferencias.rubrosDeInteres.includes(rubro);
  });

  if (interesantes.length === 0) return;
  if (!(await prepararAvisos())) return;

  for (const promo of interesantes.slice(0, 3)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Nueva promoción que te puede interesar',
        body: promo.titulo,
        data: { promoId: promo.id },
      },
      trigger: null,
    });
  }
}

/**
 * Programa un aviso 24 horas antes del vencimiento de cada código sin usar.
 * Si ya faltan menos de 24 horas, avisa enseguida.
 */
export async function programarAvisosVencimiento(
  items: { uso: UsoDePromocion; promo: Promocion | null }[]
): Promise<void> {
  if (!(await prepararAvisos())) return;

  const ahora = Date.now();
  for (const { uso, promo } of items) {
    if (!promo || uso.validadoEn) continue;

    const identificador = `vence-${uso.id}`;
    await Notifications.cancelScheduledNotificationAsync(identificador).catch(() => {});

    const finMs = new Date(promo.hasta).getTime();
    if (finMs <= ahora) continue;

    const avisoMs = finMs - UN_DIA_MS;
    const cuandoMs = avisoMs > ahora ? avisoMs : ahora + 5000;

    await Notifications.scheduleNotificationAsync({
      identifier: identificador,
      content: {
        title: 'Tu promoción vence pronto',
        body: `${promo.titulo} vence en menos de 24 horas. Mostrá tu código antes.`,
        data: { promoId: promo.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(cuandoMs),
      },
    });
  }
}

/** Borra todos los avisos programados. Se usa al apagar los avisos. */
export async function cancelarAvisos(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}