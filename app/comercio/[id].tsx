import { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator, TouchableOpacity, Linking,
  Dimensions, FlatList, Alert,
} from 'react-native';
import { useLocalSearchParams, router, Stack, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { Comercio } from '../../src/tipos';
import { obtenerComercio } from '../../src/servicios/comerciosServicio';
import { agregarFavorito, quitarFavorito } from '../../src/servicios/favoritosServicio';
import { useAuth } from '../../src/hooks/useAuth';
import ListaResenas from '../../src/componentes/ListaResenas';
import { leerComercios } from '../../src/persistencia/cacheComercios';
import { archivoLocal } from '../../src/archivos/medios';
import { textoEstado, estaAbierto } from '../../src/utils/horarios';
import { COLORES } from '../../src/constantes/colores';

const { width } = Dimensions.get('window');

export default function DetalleComercioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { usuario, actualizarUsuario } = useAuth();
  const [comercio, setComercio] = useState<Comercio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinConexion, setSinConexion] = useState(false);
  const [fotoActual, setFotoActual] = useState(0);
  const [mostrarVideo, setMostrarVideo] = useState(false);
  const [guardandoFavorito, setGuardandoFavorito] = useState(false);
  // Mapa: URL original -> ruta en el teléfono (o la misma URL si no se pudo guardar).
  const [mediosLocales, setMediosLocales] = useState<Record<string, string>>({});

  const esFavorito = !!usuario && !!id && usuario.favoritos.includes(id);

  const videoSource = comercio?.videoUrl
    ? (mediosLocales[comercio.videoUrl] ?? comercio.videoUrl)
    : null;

  const player = useVideoPlayer(videoSource, (p) => { p.loop = false; });

  // Cada vez que la pantalla vuelve a estar en primer plano, se recarga.
  useFocusEffect(
    useCallback(() => {
      if (id) cargar();
    }, [id])
  );

  // Guarda en el teléfono las fotos y el video, para verlos sin conexión.
  useEffect(() => {
    if (!comercio) return;
    const urls = [...comercio.imagenes, ...(comercio.videoUrl ? [comercio.videoUrl] : [])];
    urls.forEach((url) => {
      archivoLocal(url).then((local) => {
        setMediosLocales((previo) => ({ ...previo, [url]: local }));
      });
    });
  }, [comercio?.id]);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const data = await obtenerComercio(id);
      setComercio(data);
      setSinConexion(false);
    } catch (e: any) {
      // Sin red: se muestra la última copia guardada del comercio, si existe.
      const guardados = await leerComercios().catch(() => []);
      const copia = guardados.find((c) => c.id === id);
      if (copia) {
        setComercio(copia);
        setSinConexion(true);
      } else {
        setError(e.message);
      }
    } finally {
      setCargando(false);
    }
  }

  async function alternarFavorito() {
    // Sin cuenta no se puede guardar: se lleva al login.
    if (!usuario) {
      router.push('/(auth)/login');
      return;
    }
    if (guardandoFavorito) return;

    setGuardandoFavorito(true);
    try {
      if (esFavorito) {
        await quitarFavorito(id);
        actualizarUsuario({
          ...usuario,
          favoritos: usuario.favoritos.filter((f) => f !== id),
        });
      } else {
        const actualizado = await agregarFavorito(id);
        actualizarUsuario(actualizado);
      }
      // Vibración suave para confirmar que se guardó.
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setGuardandoFavorito(false);
    }
  }

  if (cargando) return (
    <View style={estilos.centrado}>
      <ActivityIndicator size="large" color={COLORES.primario} />
    </View>
  );

  if (error || !comercio) return (
    <View style={estilos.centrado}>
      <Text style={estilos.textoError}>{error ?? 'No se encontró el comercio.'}</Text>
      <TouchableOpacity style={estilos.botonVolver} onPress={() => router.back()}>
        <Text style={estilos.botonVolverTexto}>Volver</Text>
      </TouchableOpacity>
    </View>
  );

  const abierto = estaAbierto(comercio.horarios);
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  function abrirWhatsApp() {
    if (comercio?.whatsapp)
      Linking.openURL(`https://wa.me/${comercio.whatsapp}`);
  }

  function abrirMapa() {
    const { latitud, longitud } = comercio!.coordenadas;
    Linking.openURL(`https://maps.google.com/?q=${latitud},${longitud}`);
  }

  function llamar() {
    if (comercio?.telefono)
      Linking.openURL(`tel:${comercio.telefono}`);
  }

  function abrirInstagram() {
    if (comercio?.instagram)
      Linking.openURL(`https://instagram.com/${comercio.instagram.replace('@', '')}`);
  }

  return (
    <ScrollView style={estilos.contenedor} bounces={false}>

      {/* Botón de favorito en el encabezado */}
      <Stack.Screen
        options={{
          title: 'Comercio',
          headerBackTitle: 'Volver',
          headerRight: () => (
            <TouchableOpacity
              onPress={alternarFavorito}
              disabled={guardandoFavorito}
              style={estilos.botonFavorito}
            >
              <Text style={estilos.iconoFavorito}>{esFavorito ? '♥' : '♡'}</Text>
            </TouchableOpacity>
          ),
        }}
      />

      {sinConexion && (
        <View style={estilos.bannerSinConexion}>
          <Text style={estilos.bannerTexto}>
            Sin conexión. Mostrando la última copia guardada de este comercio.
          </Text>
        </View>
      )}

      {/* Carrusel de fotos */}
      {comercio.imagenes.length > 0 ? (
        <View>
          <FlatList
            data={comercio.imagenes}
            keyExtractor={(_, i) => i.toString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setFotoActual(idx);
            }}
            renderItem={({ item }) => (
              <Image
                source={{ uri: mediosLocales[item] ?? item }}
                style={estilos.foto}
                contentFit="cover"
                transition={300}
              />
            )}
          />
          {comercio.imagenes.length > 1 && (
            <View style={estilos.indicadores}>
              {comercio.imagenes.map((_, i) => (
                <View
                  key={i}
                  style={[estilos.indicador, i === fotoActual && estilos.indicadorActivo]}
                />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={estilos.sinFoto}>
          <Text style={estilos.sinFotoTexto}>🏪</Text>
        </View>
      )}

      {/* Video */}
      {comercio.videoUrl && (
        <View style={estilos.videoContenedor}>
          {mostrarVideo ? (
            <VideoView
              player={player}
              style={estilos.video}
              nativeControls
            />
          ) : (
            <TouchableOpacity
              style={estilos.videoPreview}
              onPress={() => {
                setMostrarVideo(true);
                player.play();
              }}
            >
              <View style={estilos.playBoton}>
                <Text style={estilos.playIcono}>▶</Text>
              </View>
              <Text style={estilos.videoTexto}>Ver video de presentación</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Estado */}
      <View style={[estilos.estadoBanner, { backgroundColor: abierto ? COLORES.exito : COLORES.error }]}>
        <Text style={estilos.estadoTexto}>{textoEstado(comercio.horarios)}</Text>
      </View>

      {/* Info principal */}
      <View style={estilos.seccion}>
        <Text style={estilos.nombre}>{comercio.nombre}</Text>
        <Text style={estilos.direccion}>📍 {comercio.direccion}</Text>
        <View style={estilos.fila}>
          <Text style={estilos.estrellas}>★ {comercio.puntaje.toFixed(1)}</Text>
          <Text style={estilos.resenas}>({comercio.cantidadResenas} reseñas)</Text>
        </View>
        <Text style={estilos.descripcion}>{comercio.descripcion}</Text>
      </View>

      {/* Acciones */}
      <View style={estilos.acciones}>
        {comercio.telefono && (
          <TouchableOpacity style={[estilos.accionBoton, { backgroundColor: COLORES.primario }]} onPress={llamar}>
            <Text style={estilos.accionIcono}>📞</Text>
            <Text style={estilos.accionTexto}>Llamar</Text>
          </TouchableOpacity>
        )}
        {comercio.whatsapp && (
          <TouchableOpacity style={[estilos.accionBoton, { backgroundColor: '#25D366' }]} onPress={abrirWhatsApp}>
            <Text style={estilos.accionIcono}>💬</Text>
            <Text style={estilos.accionTexto}>WhatsApp</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[estilos.accionBoton, { backgroundColor: COLORES.textoSecundario }]} onPress={abrirMapa}>
          <Text style={estilos.accionIcono}>🗺️</Text>
          <Text style={estilos.accionTexto}>Cómo llegar</Text>
        </TouchableOpacity>
        {comercio.instagram && (
          <TouchableOpacity style={[estilos.accionBoton, { backgroundColor: '#E1306C' }]} onPress={abrirInstagram}>
            <Text style={estilos.accionIcono}>📸</Text>
            <Text style={estilos.accionTexto}>Instagram</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Medios de pago */}
      {comercio.mediosDePago.length > 0 && (
        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>💳 Medios de pago</Text>
          <View style={estilos.chips}>
            {comercio.mediosDePago.map((m) => (
              <View key={m} style={estilos.chip}>
                <Text style={estilos.chipTexto}>{m}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Horarios */}
      {comercio.horarios.length > 0 && (
        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>🕐 Horarios</Text>
          {(() => {
            const porDia: Record<number, { abre: string; cierra: string }[]> = {};
            comercio.horarios.forEach((h) => {
              if (!porDia[h.dia]) porDia[h.dia] = [];
              porDia[h.dia].push({ abre: h.abre, cierra: h.cierra });
            });
            return Object.entries(porDia).map(([dia, tramos]) => (
              <View key={dia} style={estilos.horarioFila}>
                <Text style={estilos.horarioDia}>{dias[Number(dia)]}</Text>
                <View>
                  {tramos.map((t, i) => (
                    <Text key={i} style={estilos.horarioTramo}>
                      {t.abre} – {t.cierra}
                    </Text>
                  ))}
                </View>
              </View>
            ));
          })()}
        </View>
      )}

      {/* Reseñas: siempre visibles, también sin conexión */}
      <View style={[estilos.seccion, { marginBottom: 32 }]}>
        <Text style={estilos.seccionTitulo}>💬 Reseñas</Text>
        <ListaResenas comercioId={comercio.id} />
      </View>

    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  botonFavorito: { padding: 8 },
  iconoFavorito: { color: COLORES.blanco, fontSize: 24 },
  bannerSinConexion: {
    backgroundColor: COLORES.secundarioClaro, margin: 12, marginBottom: 0,
    padding: 10, borderRadius: 8,
  },
  bannerTexto: { fontSize: 13, color: COLORES.texto, textAlign: 'center' },
  foto: { width, height: 250 },
  sinFoto: {
    width, height: 180, backgroundColor: COLORES.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  sinFotoTexto: { fontSize: 64 },
  indicadores: {
    flexDirection: 'row', justifyContent: 'center', gap: 6,
    paddingVertical: 8, backgroundColor: COLORES.negro + '60',
    position: 'absolute', bottom: 0, width: '100%',
  },
  indicador: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: COLORES.blanco + '80',
  },
  indicadorActivo: { backgroundColor: COLORES.blanco, width: 18 },
  videoContenedor: {
    backgroundColor: COLORES.negro, margin: 12,
    borderRadius: 12, overflow: 'hidden',
  },
  video: { width: '100%', height: 200 },
  videoPreview: {
    height: 120, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 12, padding: 16,
  },
  playBoton: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: COLORES.primario, justifyContent: 'center', alignItems: 'center',
  },
  playIcono: { color: COLORES.blanco, fontSize: 20 },
  videoTexto: { color: COLORES.blanco, fontSize: 15, fontWeight: '600' },
  estadoBanner: { padding: 10, alignItems: 'center' },
  estadoTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 15 },
  seccion: {
    backgroundColor: COLORES.blanco, margin: 12,
    borderRadius: 12, padding: 16, gap: 10,
  },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: COLORES.texto },
  nombre: { fontSize: 22, fontWeight: 'bold', color: COLORES.texto },
  direccion: { fontSize: 14, color: COLORES.textoSecundario },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  estrellas: { fontSize: 16, color: COLORES.estrellas, fontWeight: '700' },
  resenas: { fontSize: 14, color: COLORES.textoSecundario },
  descripcion: { fontSize: 15, color: COLORES.texto, lineHeight: 22 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 12, gap: 8 },
  accionBoton: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10,
  },
  accionIcono: { fontSize: 16 },
  accionTexto: { color: COLORES.blanco, fontWeight: '600', fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: COLORES.fondo, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: COLORES.borde,
  },
  chipTexto: { fontSize: 13, color: COLORES.texto },
  horarioFila: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORES.borde,
  },
  horarioDia: { fontSize: 14, fontWeight: '600', color: COLORES.texto, width: 40 },
  horarioTramo: { fontSize: 14, color: COLORES.texto, textAlign: 'right' },
  textoError: { color: COLORES.error, fontSize: 15, marginBottom: 16 },
  botonVolver: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 14 },
  botonVolverTexto: { color: COLORES.blanco, fontWeight: '600' },
});