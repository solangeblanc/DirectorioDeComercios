import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  FlatList, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { Comercio, Promocion, Rubro } from '../../src/tipos';
import { obtenerComercios, obtenerRubros } from '../../src/servicios/comerciosServicio';
import { obtenerPromociones } from '../../src/servicios/promocionesServicio';
import { estaAbierto, textoEstado } from '../../src/utils/horarios';
import { calcularDistancia, formatearDistancia } from '../../src/utils/distancia';
import { COLORES } from '../../src/constantes/colores';

export default function InicioScreen() {
  const [busqueda, setBusqueda] = useState('');
  const [comercios, setComercios] = useState<Comercio[]>([]);
  const [promos, setPromos] = useState<Promocion[]>([]);
  const [rubros, setRubros] = useState<Rubro[]>([]);
  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  useEffect(() => {
    cargarTodo();
    pedirUbicacion();
  }, []);

  async function pedirUbicacion() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({});
    setUbicacion({ lat: loc.coords.latitude, lng: loc.coords.longitude });
  }

  async function cargarTodo(refrescar = false) {
    if (refrescar) setRefrescando(true);
    else setCargando(true);
    try {
      const [coms, proms, rubs] = await Promise.all([
        obtenerComercios({ porPagina: 100 }),
        obtenerPromociones('vigentes'),
        obtenerRubros(),
      ]);
      setComercios(coms.datos);
      setPromos(proms);
      setRubros(rubs);
    } catch (e) {
      // sin conexión
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }

  function handleBuscar() {
    if (busqueda.trim()) {
      router.push({ pathname: '/(tabs)/comercios', params: { q: busqueda } });
    }
  }

  // Derivados
  const abiertosAhora = comercios.filter((c) => estaAbierto(c.horarios));

  const mejorPuntuados = [...comercios]
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, 10);

  const cercaMio = ubicacion
    ? [...comercios]
        .map((c) => ({
          ...c,
          distancia: calcularDistancia(
            ubicacion.lat, ubicacion.lng,
            c.coordenadas.latitud, c.coordenadas.longitud
          ),
        }))
        .sort((a, b) => a.distancia - b.distancia)
        .slice(0, 10)
    : [];

  const promosDeHoy = promos.slice(0, 10);

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
        <Text style={estilos.textoCargando}>Cargando...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={estilos.contenedor}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={() => cargarTodo(true)}
          colors={[COLORES.primario]}
        />
      }
    >
      {/* Header */}
      <View style={estilos.header}>
        <Text style={estilos.headerTitulo}>Directorio de Comercios</Text>
        <Text style={estilos.headerSubtitulo}>Concepción del Uruguay</Text>

        {/* Buscador */}
        <View style={estilos.buscadorRow}>
          <TextInput
            style={estilos.buscador}
            value={busqueda}
            onChangeText={setBusqueda}
            onSubmitEditing={handleBuscar}
            placeholder="¿Qué estás buscando?"
            placeholderTextColor={COLORES.textoSecundario}
            returnKeyType="search"
          />
          <TouchableOpacity style={estilos.buscadorBoton} onPress={handleBuscar}>
            <Text style={estilos.buscadorBotonTexto}>Buscar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tarjetas de acceso rápido */}
      <View style={estilos.tarjetasGrid}>
        <TouchableOpacity
          style={[estilos.tarjetaRapida, { backgroundColor: COLORES.exito }]}
          onPress={() => router.push('/(tabs)/comercios')}
        >
          <Text style={estilos.tarjetaIcono}>🏪</Text>
          <Text style={estilos.tarjetaTitulo}>Abiertos ahora</Text>
          <Text style={estilos.tarjetaNumero}>{abiertosAhora.length}</Text>
          <Text style={estilos.tarjetaSubtitulo}>comercios</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.tarjetaRapida, { backgroundColor: COLORES.secundario }]}
          onPress={() => router.push('/(tabs)/promos')}
        >
          <Text style={estilos.tarjetaIcono}>🏷️</Text>
          <Text style={estilos.tarjetaTitulo}>Promos de hoy</Text>
          <Text style={estilos.tarjetaNumero}>{promosDeHoy.length}</Text>
          <Text style={estilos.tarjetaSubtitulo}>activas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.tarjetaRapida, { backgroundColor: COLORES.estrellas }]}
          onPress={() => router.push('/(tabs)/comercios')}
        >
          <Text style={estilos.tarjetaIcono}>⭐</Text>
          <Text style={estilos.tarjetaTitulo}>Mejor puntuados</Text>
          <Text style={estilos.tarjetaNumero}>{mejorPuntuados[0]?.puntaje.toFixed(1) ?? '-'}</Text>
          <Text style={estilos.tarjetaSubtitulo}>top puntaje</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.tarjetaRapida, { backgroundColor: COLORES.primario }]}
          onPress={() => router.push('/(tabs)/mapa')}
        >
          <Text style={estilos.tarjetaIcono}>📍</Text>
          <Text style={estilos.tarjetaTitulo}>Cerca mío</Text>
          <Text style={estilos.tarjetaNumero}>
            {cercaMio[0] ? formatearDistancia(cercaMio[0].distancia) : '...'}
          </Text>
          <Text style={estilos.tarjetaSubtitulo}>el más cercano</Text>
        </TouchableOpacity>
      </View>

      {/* Rubros */}
      <View style={estilos.seccion}>
        <Text style={estilos.seccionTitulo}>Explorar por rubro</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={estilos.rubrosRow}>
            {rubros.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[estilos.rubroChip, { backgroundColor: r.color + '20', borderColor: r.color }]}
                onPress={() => router.push({ pathname: '/(tabs)/comercios', params: { rubroId: r.id } })}
              >
                <Text style={estilos.rubroIcono}></Text>
                <Text style={[estilos.rubroNombre, { color: r.color }]}>{r.nombre}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Abiertos ahora */}
      {abiertosAhora.length > 0 && (
        <View style={estilos.seccion}>
          <View style={estilos.seccionHeader}>
            <Text style={estilos.seccionTitulo}>🟢 Abiertos ahora</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/comercios')}>
              <Text style={estilos.verTodos}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={estilos.horizontalRow}>
              {abiertosAhora.slice(0, 8).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={estilos.tarjetaComercio}
                  onPress={() => router.push(`/comercio/${c.id}`)}
                >
                  <Text style={estilos.comercioNombre} numberOfLines={2}>{c.nombre}</Text>
                  <Text style={estilos.comercioEstado}>{textoEstado(c.horarios)}</Text>
                  <Text style={estilos.comercioEstrellas}>★ {c.puntaje.toFixed(1)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Mejor puntuados */}
      {mejorPuntuados.length > 0 && (
        <View style={estilos.seccion}>
          <View style={estilos.seccionHeader}>
            <Text style={estilos.seccionTitulo}>⭐ Mejor puntuados</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/comercios')}>
              <Text style={estilos.verTodos}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={estilos.horizontalRow}>
              {mejorPuntuados.slice(0, 8).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={estilos.tarjetaComercio}
                  onPress={() => router.push(`/comercio/${c.id}`)}
                >
                  <Text style={estilos.comercioNombre} numberOfLines={2}>{c.nombre}</Text>
                  <Text style={estilos.comercioEstrellas}>★ {c.puntaje.toFixed(1)}</Text>
                  <Text style={estilos.comercioResenas}>({c.cantidadResenas} reseñas)</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Cerca mío */}
      {cercaMio.length > 0 && (
        <View style={estilos.seccion}>
          <View style={estilos.seccionHeader}>
            <Text style={estilos.seccionTitulo}>📍 Cerca mío</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/mapa')}>
              <Text style={estilos.verTodos}>Ver mapa</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={estilos.horizontalRow}>
              {cercaMio.slice(0, 8).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={estilos.tarjetaComercio}
                  onPress={() => router.push(`/comercio/${c.id}`)}
                >
                  <Text style={estilos.comercioNombre} numberOfLines={2}>{c.nombre}</Text>
                  <Text style={estilos.comercioDistancia}>
                    📍 {formatearDistancia((c as any).distancia)}
                  </Text>
                  <Text style={estilos.comercioEstrellas}>★ {c.puntaje.toFixed(1)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Promos vigentes */}
      {promosDeHoy.length > 0 && (
        <View style={[estilos.seccion, { marginBottom: 24 }]}>
          <View style={estilos.seccionHeader}>
            <Text style={estilos.seccionTitulo}>🏷️ Promos vigentes</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/promos')}>
              <Text style={estilos.verTodos}>Ver todas</Text>
            </TouchableOpacity>
          </View>
          {promosDeHoy.slice(0, 3).map((p) => (
            <TouchableOpacity
              key={p.id}
              style={estilos.tarjetaPromo}
              onPress={() => router.push(`/promocion/${p.id}`)}
            >
              <View style={estilos.promoIzq}>
                {p.descuento && (
                  <View style={estilos.promoBadge}>
                    <Text style={estilos.promoBadgeTexto}>{p.descuento}%</Text>
                    <Text style={estilos.promoBadgeOff}>OFF</Text>
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.promoTitulo} numberOfLines={1}>{p.titulo}</Text>
                <Text style={estilos.promoDetalle} numberOfLines={1}>{p.detalle}</Text>
                {p.soloApp && (
                  <Text style={estilos.promoSoloApp}>📱 Solo App</Text>
                )}
              </View>
              <Text style={estilos.promoFlecha}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  textoCargando: { marginTop: 12, color: COLORES.textoSecundario, fontSize: 15 },

  // Header
  header: {
    backgroundColor: COLORES.primario,
    padding: 20,
    paddingTop: 24,
    gap: 4,
  },
  headerTitulo: { fontSize: 22, fontWeight: 'bold', color: COLORES.blanco },
  headerSubtitulo: { fontSize: 14, color: COLORES.primarioClaro, marginBottom: 12 },
  buscadorRow: { flexDirection: 'row', gap: 8 },
  buscador: {
    flex: 1, backgroundColor: COLORES.blanco, borderRadius: 10,
    padding: 12, fontSize: 15, color: COLORES.texto,
  },
  buscadorBoton: {
    backgroundColor: COLORES.secundario, borderRadius: 10,
    paddingHorizontal: 16, justifyContent: 'center',
  },
  buscadorBotonTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 15 },

  // Tarjetas rápidas
  tarjetasGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    padding: 12, gap: 10,
  },
  tarjetaRapida: {
    width: '47%', borderRadius: 14,
    padding: 16, gap: 2,
  },
  tarjetaIcono: { fontSize: 28 },
  tarjetaTitulo: { fontSize: 13, color: COLORES.blanco, fontWeight: '600', marginTop: 4 },
  tarjetaNumero: { fontSize: 28, fontWeight: 'bold', color: COLORES.blanco },
  tarjetaSubtitulo: { fontSize: 12, color: COLORES.blanco + 'cc' },

  // Secciones
  seccion: { marginHorizontal: 12, marginBottom: 16 },
  seccionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  seccionTitulo: { fontSize: 17, fontWeight: '700', color: COLORES.texto },
  verTodos: { fontSize: 14, color: COLORES.primario, fontWeight: '600' },

  // Rubros
  rubrosRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  rubroChip: {
    borderRadius: 20, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 8,
    alignItems: 'center', gap: 2,
  },
  rubroIcono: { fontSize: 18 },
  rubroNombre: { fontSize: 12, fontWeight: '600' },

  // Tarjetas de comercio horizontal
  horizontalRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  tarjetaComercio: {
    backgroundColor: COLORES.blanco, borderRadius: 12,
    padding: 14, width: 150, borderWidth: 1,
    borderColor: COLORES.borde, gap: 4,
  },
  comercioNombre: { fontSize: 14, fontWeight: '700', color: COLORES.texto },
  comercioEstado: { fontSize: 12, color: COLORES.exito, fontWeight: '600' },
  comercioEstrellas: { fontSize: 13, color: COLORES.estrellas, fontWeight: '700' },
  comercioResenas: { fontSize: 11, color: COLORES.textoSecundario },
  comercioDistancia: { fontSize: 12, color: COLORES.primario, fontWeight: '600' },

  // Promos
  tarjetaPromo: {
    backgroundColor: COLORES.blanco, borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: COLORES.borde,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginBottom: 8,
  },
  promoIzq: { width: 50, alignItems: 'center' },
  promoBadge: {
    backgroundColor: COLORES.secundario, borderRadius: 8,
    padding: 6, alignItems: 'center',
  },
  promoBadgeTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 16 },
  promoBadgeOff: { color: COLORES.blanco, fontSize: 10, fontWeight: '600' },
  promoTitulo: { fontSize: 15, fontWeight: '700', color: COLORES.texto },
  promoDetalle: { fontSize: 13, color: COLORES.textoSecundario },
  promoSoloApp: { fontSize: 12, color: COLORES.primario, fontWeight: '600', marginTop: 2 },
  promoFlecha: { fontSize: 24, color: COLORES.textoSecundario },
});