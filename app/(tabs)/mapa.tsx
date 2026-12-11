import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ActivityIndicator,
  TouchableOpacity, ScrollView,
} from 'react-native';
import WebView from 'react-native-webview';
import * as Location from 'expo-location';
import { COLORES } from '../../src/constantes/colores';
import { useComercios } from '../../src/hooks/useComercios';

export default function MapaScreen() {
  const { comercios, rubros, cargando, sinConexion } = useComercios();
  const [rubroSeleccionado, setRubroSeleccionado] = useState<string | null>(null);
  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [sinPermiso, setSinPermiso] = useState(false);

  useEffect(() => {
    pedirUbicacion();
  }, []);

  async function pedirUbicacion() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setSinPermiso(true);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setUbicacion({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch {
      setSinPermiso(true);
    }
  }

  const comerciosFiltrados = rubroSeleccionado
    ? comercios.filter((c) => c.rubroId === rubroSeleccionado)
    : comercios;

  const centro = ubicacion ?? { lat: -32.4835, lng: -58.2312 };

  function generarHTML() {
    const marcadores = comerciosFiltrados
      .filter((c) => c.coordenadas?.latitud && c.coordenadas?.longitud)
      .map((c) => {
        const rubro = rubros.find((r) => r.id === c.rubroId);
        const color = rubro?.color ?? '#1a56db';
        return `
          L.circleMarker([${c.coordenadas.latitud}, ${c.coordenadas.longitud}], {
            radius: 10,
            fillColor: '${color}',
            color: '#fff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9
          }).addTo(map).bindPopup(
            '<b>${c.nombre.replace(/'/g, "\\'")}</b><br>${c.direccion.replace(/'/g, "\\'")}'
          );
        `;
      })
      .join('\n');

    const marcadorUsuario = ubicacion
      ? `
        L.circleMarker([${ubicacion.lat}, ${ubicacion.lng}], {
          radius: 12,
          fillColor: '#1a56db',
          color: '#fff',
          weight: 3,
          opacity: 1,
          fillOpacity: 1
        }).addTo(map).bindPopup('<b>Tu ubicación</b>');
      `
      : '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body, #map { width: 100%; height: 100%; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([${centro.lat}, ${centro.lng}], 15);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap',
            maxZoom: 19
          }).addTo(map);
          ${marcadores}
          ${marcadorUsuario}
        </script>
      </body>
      </html>
    `;
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
        <Text style={estilos.textoCargando}>Cargando mapa...</Text>
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      {sinPermiso && (
        <View style={estilos.avisoBanner}>
          <Text style={estilos.avisoTexto}>
            📍 Sin permiso de ubicación. Mostrando centro de la ciudad.
          </Text>
        </View>
      )}

      {sinConexion && (
        <View style={estilos.bannerSinConexion}>
          <Text style={estilos.bannerTexto}>
            Sin conexión. El mapa necesita internet para cargar.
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
          style={[estilos.chip, !rubroSeleccionado && estilos.chipActivo]}
          onPress={() => setRubroSeleccionado(null)}
        >
          <Text style={[estilos.chipTexto, !rubroSeleccionado && estilos.chipTextoActivo]}>
            Todos
          </Text>
        </TouchableOpacity>
        {rubros.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={[
              estilos.chip,
              rubroSeleccionado === r.id && { backgroundColor: r.color, borderColor: r.color },
            ]}
            onPress={() => setRubroSeleccionado(rubroSeleccionado === r.id ? null : r.id)}
          >
            <Text style={[
              estilos.chipTexto,
              rubroSeleccionado === r.id && estilos.chipTextoActivo,
            ]}>
              {r.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <WebView
        source={{ html: generarHTML() }}
        style={estilos.mapa}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => (
          <View style={estilos.centrado}>
            <ActivityIndicator size="large" color={COLORES.primario} />
          </View>
        )}
      />

      <View style={estilos.contador}>
        <Text style={estilos.contadorTexto}>
          {comerciosFiltrados.length} comercios en el mapa
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  textoCargando: { marginTop: 12, color: COLORES.textoSecundario, fontSize: 15 },
  avisoBanner: {
    backgroundColor: COLORES.advertencia,
    padding: 10,
    alignItems: 'center',
  },
  avisoTexto: { color: COLORES.blanco, fontSize: 13, fontWeight: '600' },
  bannerSinConexion: {
    backgroundColor: COLORES.secundarioClaro, marginHorizontal: 12, marginTop: 8,
    padding: 10, borderRadius: 8,
  },
  bannerTexto: { fontSize: 13, color: COLORES.texto, textAlign: 'center' },
  rubrosScroll: {
    flexGrow: 0, backgroundColor: COLORES.blanco,
    borderBottomWidth: 1, borderBottomColor: COLORES.borde,
  },
  rubrosContenido: { paddingHorizontal: 12, paddingVertical: 10, gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: COLORES.borde, backgroundColor: COLORES.blanco,
  },
  chipActivo: { backgroundColor: COLORES.primario, borderColor: COLORES.primario },
  chipTexto: { fontSize: 13, color: COLORES.texto },
  chipTextoActivo: { color: COLORES.blanco, fontWeight: '600' },
  mapa: { flex: 1 },
  contador: {
    backgroundColor: COLORES.blanco, padding: 10,
    alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORES.borde,
  },
  contadorTexto: { fontSize: 13, color: COLORES.textoSecundario, fontWeight: '600' },
});