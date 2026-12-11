import { useCallback, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { obtenerResenas, borrarResena, reportarResena } from '../servicios/resenasServicio';
import { sincronizarResenas } from '../servicios/sincronizarResenas';
import { leerPendientes, ResenaPendiente } from '../persistencia/colaResenas';
import { useAuth } from '../hooks/useAuth';
import { Resena } from '../tipos';
import { COLORES } from '../constantes/colores';

interface Props {
  comercioId: string;
}

export default function ListaResenas({ comercioId }: Props) {
  const { usuario } = useAuth();
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [pendientes, setPendientes] = useState<ResenaPendiente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    setError(null);
    // Primero intenta subir lo que quedó sin conexión.
    const sync = await sincronizarResenas().catch(() => ({ subidas: 0, rechazadas: [] as string[] }));
    if (sync.rechazadas.length > 0) {
      Alert.alert(
        'Reseñas no publicadas',
        `La API no aceptó estas reseñas:\n\n${sync.rechazadas.join('\n\n')}`
      );
    }

    const cola = await leerPendientes();
    setPendientes(cola.filter((p) => p.comercioId === comercioId));

    try {
      const respuesta = await obtenerResenas(comercioId);
      setResenas(respuesta.datos);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // Se recarga cada vez que la ficha vuelve a estar visible.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [comercioId])
  );

  function esMia(r: Resena): boolean {
    return !!usuario && usuario.id === r.usuarioId;
  }

  // Ya reseñaste si tenés una publicada o una pendiente en este comercio.
  const yaReseno =
    !!usuario &&
    (resenas.some((r) => r.usuarioId === usuario.id) || pendientes.length > 0);
  const puedeEscribir = !yaReseno && (!usuario || usuario.rol === 'vecino');

  function escribir() {
    if (!usuario) {
      router.push('/(auth)/login');
      return;
    }
    router.push(`/resena/${comercioId}`);
  }

  function editar(r: Resena) {
    router.push({
      pathname: '/resena/[id]',
      params: {
        id: comercioId,
        resenaId: r.id,
        estrellas: String(r.estrellas),
        comentario: r.comentario,
      },
    });
  }

  function confirmarBorrar(r: Resena) {
    Alert.alert('Borrar reseña', '¿Querés borrar tu reseña? No se puede recuperar.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          try {
            await borrarResena(r.id);
            setResenas((previas) => previas.filter((x) => x.id !== r.id));
          } catch (e: any) {
            Alert.alert('No se pudo borrar', e.message);
          }
        },
      },
    ]);
  }

  function confirmarReporte(r: Resena) {
    if (!usuario) {
      router.push('/(auth)/login');
      return;
    }
    Alert.alert(
      'Reportar reseña',
      '¿Querés reportar esta reseña por contenido ofensivo? La vamos a revisar.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reportar',
          style: 'destructive',
          onPress: async () => {
            try {
              const actualizada = await reportarResena(r.id);
              setResenas((previas) => previas.map((x) => (x.id === r.id ? actualizada : x)));
              Alert.alert('Gracias', 'Recibimos tu reporte.');
            } catch (e: any) {
              Alert.alert('No se pudo reportar', e.message);
            }
          },
        },
      ]
    );
  }

  if (cargando) {
    return <ActivityIndicator color={COLORES.primario} style={estilos.espacio} />;
  }

  return (
    <View style={estilos.lista}>
      {puedeEscribir && (
        <TouchableOpacity style={estilos.botonEscribir} onPress={escribir}>
          <Text style={estilos.botonEscribirTexto}>✏️ Escribir reseña</Text>
        </TouchableOpacity>
      )}

      {error && (
        <View style={estilos.avisoSinConexion}>
          <Text style={estilos.avisoTexto}>
            {error} Las reseñas que escribas sin conexión se guardan y se suben después.
          </Text>
          <TouchableOpacity onPress={() => { setCargando(true); cargar(); }}>
            <Text style={estilos.reintentar}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      {pendientes.map((p) => (
        <View key={p.id} style={[estilos.tarjeta, estilos.tarjetaPendiente]}>
          <View style={estilos.cabecera}>
            <Text style={estilos.estrellas}>
              {'★'.repeat(p.estrellas)}{'☆'.repeat(5 - p.estrellas)}
            </Text>
            <Text style={estilos.pendiente}>Pendiente de subir</Text>
          </View>
          <Text style={estilos.comentario}>{p.comentario}</Text>
        </View>
      ))}

      {resenas.map((r) => (
        <View key={r.id} style={estilos.tarjeta}>
          <View style={estilos.cabecera}>
            <Text style={estilos.estrellas}>
              {'★'.repeat(r.estrellas)}{'☆'.repeat(5 - r.estrellas)}
            </Text>
            <Text style={estilos.fecha}>{formatearFecha(r.creadaEn)}</Text>
          </View>

          <Text style={estilos.comentario}>{r.comentario}</Text>

          {r.respuesta && (
            <View style={estilos.respuesta}>
              <Text style={estilos.respuestaEtiqueta}>Respuesta del comercio</Text>
              <Text style={estilos.respuestaTexto}>{r.respuesta}</Text>
            </View>
          )}

          {esMia(r) ? (
            <View style={estilos.acciones}>
              <TouchableOpacity onPress={() => editar(r)}>
                <Text style={estilos.accion}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmarBorrar(r)}>
                <Text style={estilos.accionPeligro}>Borrar</Text>
              </TouchableOpacity>
            </View>
          ) : usuario?.rol === 'vecino' || !usuario ? (
            <View style={estilos.acciones}>
              {r.reportada ? (
                <Text style={estilos.reportada}>Reportada, la estamos revisando</Text>
              ) : (
                <TouchableOpacity onPress={() => confirmarReporte(r)}>
                  <Text style={estilos.accionSuave}>Reportar</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}
        </View>
      ))}

      {resenas.length === 0 && pendientes.length === 0 && !error && (
        <Text style={estilos.textoVacio}>Todavía no hay reseñas. ¿Querés ser la primera?</Text>
      )}
    </View>
  );
}

/**
 * "2026-09-10T17:05:00-03:00" -> "10/09/2026".
 * Toma la fecha tal como viene de la API, sin convertir la zona horaria.
 */
export function formatearFecha(iso: string): string {
  const [fecha] = iso.split('T');
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

const estilos = StyleSheet.create({
  espacio: { marginVertical: 16 },
  lista: { gap: 10 },
  botonEscribir: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    padding: 12, alignItems: 'center',
  },
  botonEscribirTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 15 },
  avisoSinConexion: {
    backgroundColor: COLORES.secundarioClaro, borderRadius: 8, padding: 10, gap: 6,
  },
  avisoTexto: { fontSize: 13, color: COLORES.texto },
  reintentar: { color: COLORES.primario, fontWeight: '600' },
  tarjeta: {
    backgroundColor: COLORES.fondo, borderRadius: 10,
    padding: 12, gap: 6, borderWidth: 1, borderColor: COLORES.borde,
  },
  tarjetaPendiente: { borderStyle: 'dashed', borderColor: COLORES.advertencia },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  estrellas: { fontSize: 15, color: COLORES.estrellas, fontWeight: '700' },
  fecha: { fontSize: 12, color: COLORES.textoSecundario },
  pendiente: { fontSize: 12, color: COLORES.advertencia, fontWeight: '700' },
  comentario: { fontSize: 15, color: COLORES.texto, lineHeight: 21 },
  respuesta: {
    backgroundColor: COLORES.blanco, borderRadius: 8,
    padding: 10, marginTop: 4, gap: 2, borderLeftWidth: 3, borderLeftColor: COLORES.primario,
  },
  respuestaEtiqueta: { fontSize: 12, fontWeight: '700', color: COLORES.primario },
  respuestaTexto: { fontSize: 14, color: COLORES.texto },
  acciones: { flexDirection: 'row', gap: 20, marginTop: 6 },
  accion: { color: COLORES.primario, fontWeight: '600', fontSize: 14 },
  accionPeligro: { color: COLORES.error, fontWeight: '600', fontSize: 14 },
  accionSuave: { color: COLORES.textoSecundario, fontSize: 13 },
  reportada: { color: COLORES.textoSecundario, fontSize: 13, fontStyle: 'italic' },
  textoVacio: { color: COLORES.textoSecundario, fontSize: 14, textAlign: 'center', padding: 8 },
});