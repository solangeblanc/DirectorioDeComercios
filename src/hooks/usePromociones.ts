import { useCallback, useEffect, useRef, useState } from 'react';
import { Promocion } from '../tipos';
import { obtenerPromociones, EstadoPromo } from '../servicios/promocionesServicio';
import { guardarCache, leerCache } from '../persistencia/cache';
import { useHayRed } from './useRed';

/** Una promoción vencida no se muestra, esté guardada o no. */
function estaVigente(p: Promocion): boolean {
  return new Date(p.hasta).getTime() > Date.now();
}

export interface EstadoPromociones {
  promos: Promocion[];
  cargando: boolean;
  refrescando: boolean;
  error: string | null;
  sinConexion: boolean;
  ultimaSync: string | null;
  recargar: (desdeRefresh?: boolean) => Promise<void>;
}

/**
 * Muestra primero lo guardado para la pestaña elegida y después pide la API.
 * Sin red, o si la API falla, muestra lo guardado con el aviso.
 */
export function usePromociones(estado: EstadoPromo): EstadoPromociones {
  const [promos, setPromos] = useState<Promocion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [falloApi, setFalloApi] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<string | null>(null);

  const hayRed = useHayRed();
  const primeraVez = useRef(true);
  const clave = `promos:${estado}`;

  const recargar = useCallback(
    async (desdeRefresh = false) => {
      if (desdeRefresh) setRefrescando(true);
      try {
        const lista = await obtenerPromociones(estado);
        const vigentes = lista.filter(estaVigente);
        await guardarCache(clave, vigentes);
        setPromos(vigentes);
        setUltimaSync(new Date().toISOString());
        setFalloApi(false);
        setError(null);
      } catch (e: any) {
        const guardadas = await leerCache<Promocion[]>(clave).catch(() => null);
        if (guardadas) {
          setPromos(guardadas.valor.filter(estaVigente));
          setUltimaSync(guardadas.actualizado);
          setFalloApi(true);
        } else {
          setError(e.message || 'No se pudieron cargar las promociones.');
        }
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [estado, clave]
  );

  // Al cambiar de pestaña: mostrar lo guardado de esa pestaña y después pedir la API.
  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setPromos([]);
    setUltimaSync(null);
    setError(null);
    (async () => {
      const guardadas = await leerCache<Promocion[]>(clave).catch(() => null);
      if (cancelado) return;
      if (guardadas) {
        setPromos(guardadas.valor.filter(estaVigente));
        setUltimaSync(guardadas.actualizado);
        setCargando(false);
      }
      await recargar();
    })();
    return () => {
      cancelado = true;
    };
  }, [clave, recargar]);

  // Cuando vuelve la red, se actualiza sola. La primera vez no, porque ya carga el efecto de arriba.
  const recargarRef = useRef(recargar);
  recargarRef.current = recargar;
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    if (hayRed) recargarRef.current();
  }, [hayRed]);

  return {
    promos,
    cargando,
    refrescando,
    error,
    sinConexion: falloApi || !hayRed,
    ultimaSync,
    recargar,
  };
}