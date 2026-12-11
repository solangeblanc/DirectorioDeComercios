import { useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { Comercio } from '../../src/tipos';
import { useComercios } from '../../src/hooks/useComercios';
import { estaAbierto, textoEstado } from '../../src/utils/horarios';
import { calcularDistancia, formatearDistancia } from '../../src/utils/distancia';
import { COLORES } from '../../src/constantes/colores';

type Orden = 'nombre' | 'distancia';
interface Punto { lat: number; lng: number; }

function formatearSync(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

export default function ComerciosScreen() {
  const params = useLocalSearchParams<{ q?: string; rubroId?: string }>();
  const {
    comercios, rubros, cargando, refrescando, error, sinConexion, ultimaSync, recargar,
  } = useComercios();

  const [busqueda, setBusqueda] = useState(params.q ?? '');
  const [rubroSeleccionado, setRubroSeleccionado] = useState<string | null>(params.rubroId ?? null);
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [orden, setOrden] = useState<Orden>('nombre');
  const [ubicacion, setUbicacion] = useState<Punto | null>(null);
  const [sinPermiso, setSinPermiso] = useState(false);

  // La ubicación se pide sólo cuando el usuario elige "Más cerca", no al abrir la pantalla.
  async function ordenarPorDistancia() {
    if (orden === 'distancia') {
      setOrden('nombre');
      return;
    }
    setOrden('distancia');
    if (ubicacion) return;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setSinPermiso(true);
        setOrden('nombre');
        return;
      }
      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUbicacion({ lat: posicion.coords.latitude, lng: posicion.coords.longitude });
    } catch {
      setSinPermiso(true);
      setOrden('nombre');
    }
  }

  const filtrados = comercios.filter((c) => {
    const matchBusqueda =
      busqueda.trim() === '' ||
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.descripcion.toLowerCase().includes(busqueda.toLowerCase());
    const matchRubro = !rubroSeleccionado || c.rubroId === rubroSeleccionado;
    const matchAbierto = !soloAbiertos || estaAbierto(c.horarios);
    return matchBusqueda && matchRubro && matchAbierto;
  });

  // Distancia en metros desde el usuario, para cada comercio. Vacío si no hay ubicación.
  const distancias = new Map<string, number>();
  if (ubicacion) {
    filtrados.forEach((c) =>
      distancias.set(
        c.id,
        calcularDistancia(ubicacion.lat, ubicacion.lng, c.coordenadas.latitud, c.coordenadas.longitud)
      )
    );
  }

  const comerciosFiltrados =
    orden === 'distancia' && ubicacion
      ? [...filtrados].sort((a, b) => (distancias.get(a.id) ?? 0) - (distancias.get(b.id) ?? 0))
      : filtrados;

  function renderComercio({ item }: { item: Comercio }) {
    const rubro = rubros.find((r) => r.id === item.rubroId);
    const abierto = estaAbierto(item.horarios);
    const distancia = distancias.get(item.id);
    return (
      <TouchableOpacity
        style={estilos.tarjeta}
        onPress={() => router.push(`/comercio/${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={estilos.tarjetaContenido}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>{item.nombre}</Text>
            <Text style={estilos.rubro}>{rubro?.nombre ?? item.rubroId}</Text>
            <Text style={[estilos.estado, { color: abierto ? COLORES.exito : COLORES.error }]}>
              {textoEstado(item.horarios)}
            </Text>
            <View style={estilos.fila}>
              <Text style={estilos.estrellas}>★ {item.puntaje.toFixed(1)}</Text>
              <Text style={estilos.resenas}>({item.cantidadResenas} reseñas)</Text>
              {distancia !== undefined && (
                <Text style={estilos.distancia}>· a {formatearDistancia(distancia)}</Text>
              )}
            </View>
          </View>
          <Text style={estilos.flecha}>›</Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
        <Text style={estilos.textoCargando}>Cargando comercios...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.textoError}>{error}</Text>
        <TouchableOpacity style={estilos.botonReintentar} onPress={() => recargar()}>
          <Text style={estilos.botonReintentarTexto}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const masCercaActivo = orden === 'distancia' && !!ubicacion;

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.barraTop}>
        <TextInput
          style={estilos.inputBusqueda}
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar comercios..."
          placeholderTextColor={COLORES.textoSecundario}
        />
      </View>

      {sinConexion && (
        <View style={estilos.bannerSinConexion}>
          <Text style={estilos.bannerTexto}>
            Sin conexión. Mostrando datos guardados
            {ultimaSync ? ` del ${formatearSync(ultimaSync)}` : ''}.
          </Text>
        </View>
      )}

      {sinPermiso && (
        <View style={estilos.bannerSinConexion}>
          <Text style={estilos.bannerTexto}>
            Sin permiso de ubicación. Los comercios se ordenan por nombre.
          </Text>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={estilos.rubrosScroll}
        contentContainerStyle={estilos.rubrosContenido}
      >
        <TouchableOpacity
          style={[estilos.chipRubro, !rubroSeleccionado && estilos.chipRubroActivo]}
          onPress={() => setRubroSeleccionado(null)}
        >
          <Text style={[estilos.chipRubroTexto, !rubroSeleccionado && estilos.chipRubroTextoActivo]}>
            Todos
          </Text>
        </TouchableOpacity>
        {rubros.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={[estilos.chipRubro, rubroSeleccionado === r.id && estilos.chipRubroActivo]}
            onPress={() => setRubroSeleccionado(rubroSeleccionado === r.id ? null : r.id)}
          >
            <Text style={[estilos.chipRubroTexto, rubroSeleccionado === r.id && estilos.chipRubroTextoActivo]}>
              {r.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={estilos.filaChips}>
        <TouchableOpacity
          style={[estilos.chipAbierto, soloAbiertos && estilos.chipAbiertoActivo]}
          onPress={() => setSoloAbiertos(!soloAbiertos)}
        >
          <Text style={[estilos.chipAbiertoTexto, soloAbiertos && estilos.chipAbiertoTextoActivo]}>
            {soloAbiertos ? '✓ ' : ''}Abierto ahora
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.chipAbierto, masCercaActivo && estilos.chipAbiertoActivo]}
          onPress={ordenarPorDistancia}
        >
          <Text style={[estilos.chipAbiertoTexto, masCercaActivo && estilos.chipAbiertoTextoActivo]}>
            {masCercaActivo ? '✓ ' : ''}📍 Más cerca
          </Text>
        </TouchableOpacity>
      </View>

      {comerciosFiltrados.length === 0 ? (
        <View style={estilos.centrado}>
          <Text style={estilos.textoVacio}>No se encontraron comercios.</Text>
        </View>
      ) : (
        <FlatList
          data={comerciosFiltrados}
          keyExtractor={(item) => item.id}
          renderItem={renderComercio}
          contentContainerStyle={estilos.lista}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={() => recargar(true)}
              colors={[COLORES.primario]}
            />
          }
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  barraTop: { backgroundColor: COLORES.blanco, padding: 12, borderBottomWidth: 1, borderBottomColor: COLORES.borde },
  inputBusqueda: {
    backgroundColor: COLORES.fondo, borderRadius: 10, borderWidth: 1,
    borderColor: COLORES.borde, padding: 12, fontSize: 16, color: COLORES.texto,
  },
  bannerSinConexion: {
    backgroundColor: COLORES.secundarioClaro, marginHorizontal: 12, marginTop: 8,
    padding: 10, borderRadius: 8,
  },
  bannerTexto: { fontSize: 13, color: COLORES.texto, textAlign: 'center' },
  rubrosScroll: { flexGrow: 0, backgroundColor: COLORES.blanco },
  rubrosContenido: { paddingHorizontal: 12, paddingVertical: 10, gap: 8, alignItems: 'center' },
  chipRubro: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: COLORES.borde, backgroundColor: COLORES.blanco,
  },
  chipRubroActivo: { backgroundColor: COLORES.primario, borderColor: COLORES.primario },
  chipRubroTexto: { fontSize: 13, color: COLORES.texto },
  chipRubroTextoActivo: { color: COLORES.blanco, fontWeight: '600' },
  filaChips: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, marginVertical: 8 },
  chipAbierto: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: COLORES.borde,
    backgroundColor: COLORES.blanco,
  },
  chipAbiertoActivo: { backgroundColor: COLORES.exito, borderColor: COLORES.exito },
  chipAbiertoTexto: { fontSize: 13, color: COLORES.texto },
  chipAbiertoTextoActivo: { color: COLORES.blanco, fontWeight: '600' },
  lista: { padding: 12, gap: 10 },
  tarjeta: {
    backgroundColor: COLORES.blanco, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: COLORES.borde,
  },
  tarjetaContenido: { flexDirection: 'row', alignItems: 'center' },
  nombre: { fontSize: 17, fontWeight: '700', color: COLORES.texto },
  rubro: { fontSize: 13, color: COLORES.textoSecundario, marginTop: 2 },
  estado: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  fila: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4, flexWrap: 'wrap' },
  estrellas: { fontSize: 14, color: COLORES.estrellas, fontWeight: '700' },
  resenas: { fontSize: 13, color: COLORES.textoSecundario },
  distancia: { fontSize: 13, color: COLORES.primario, fontWeight: '600' },
  flecha: { fontSize: 24, color: COLORES.textoSecundario },
  textoCargando: { marginTop: 12, color: COLORES.textoSecundario, fontSize: 15 },
  textoError: { color: COLORES.error, fontSize: 15, textAlign: 'center', marginBottom: 16 },
  botonReintentar: { backgroundColor: COLORES.primario, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  botonReintentarTexto: { color: COLORES.blanco, fontWeight: '600' },
  textoVacio: { color: COLORES.textoSecundario, fontSize: 15 },
});