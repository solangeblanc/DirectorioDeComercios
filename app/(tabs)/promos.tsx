import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { Promocion } from '../../src/tipos';
import type { EstadoPromo } from '../../src/servicios/promocionesServicio';
import { usePromociones } from '../../src/hooks/usePromociones';
import { useAuth } from '../../src/hooks/useAuth';
import { avisarPromosNuevas } from '../../src/notificaciones/avisos';
import { COLORES } from '../../src/constantes/colores';

const ESTADOS: { key: EstadoPromo; label: string }[] = [
  { key: 'vigentes', label: 'Vigentes' },
  { key: 'proximas', label: 'Próximas' },
  { key: 'por-vencer', label: 'Por vencer' },
];

function formatearSync(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

export default function PromosScreen() {
  const [estado, setEstado] = useState<EstadoPromo>('vigentes');
  const { usuario } = useAuth();
  const {
    promos, cargando, refrescando, error, sinConexion, ultimaSync, recargar,
  } = usePromociones(estado);

  // Avisa de promos nuevas que interesen al vecino, sólo en Vigentes y con los avisos activos.
  useEffect(() => {
    if (estado === 'vigentes' && usuario && usuario.avisosActivos && promos.length > 0) {
      avisarPromosNuevas(promos, usuario);
    }
  }, [promos, estado, usuario?.id]);

  function renderPromo({ item }: { item: Promocion }) {
    const hasta = new Date(item.hasta).toLocaleDateString('es-AR', {
      day: 'numeric', month: 'short',
    });
    return (
      <TouchableOpacity
        style={estilos.tarjeta}
        onPress={() => router.push(`/promocion/${item.id}`)}
        activeOpacity={0.7}
      >
        {item.descuento !== null && (
          <View style={estilos.badge}>
            <Text style={estilos.badgeTexto}>{item.descuento}% OFF</Text>
          </View>
        )}
        {item.soloApp && (
          <View style={[estilos.badge, estilos.badgeApp]}>
            <Text style={estilos.badgeTexto}>Solo App</Text>
          </View>
        )}
        <Text style={estilos.titulo}>{item.titulo}</Text>
        <Text style={estilos.detalle} numberOfLines={2}>{item.detalle}</Text>
        <Text style={estilos.hasta}>Hasta el {hasta}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={estilos.contenedor}>
      {/* Tabs de estado */}
      <View style={estilos.tabs}>
        {ESTADOS.map((e) => (
          <TouchableOpacity
            key={e.key}
            style={[estilos.tab, estado === e.key && estilos.tabActivo]}
            onPress={() => setEstado(e.key)}
          >
            <Text style={[estilos.tabTexto, estado === e.key && estilos.tabTextoActivo]}>
              {e.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {sinConexion && !cargando && (
        <View style={estilos.bannerSinConexion}>
          <Text style={estilos.bannerTexto}>
            Sin conexión. Mostrando promociones guardadas
            {ultimaSync ? ` del ${formatearSync(ultimaSync)}` : ''}. Pueden haber cambiado.
          </Text>
        </View>
      )}

      {cargando ? (
        <View style={estilos.centrado}>
          <ActivityIndicator size="large" color={COLORES.primario} />
        </View>
      ) : error ? (
        <View style={estilos.centrado}>
          <Text style={estilos.textoError}>{error}</Text>
          <TouchableOpacity style={estilos.botonReintentar} onPress={() => recargar()}>
            <Text style={estilos.botonReintentarTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : promos.length === 0 ? (
        <View style={estilos.centrado}>
          <Text style={estilos.textoVacio}>No hay promociones en esta categoría.</Text>
        </View>
      ) : (
        <FlatList
          data={promos}
          keyExtractor={(item) => item.id}
          renderItem={renderPromo}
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
  tabs: { flexDirection: 'row', backgroundColor: COLORES.blanco, borderBottomWidth: 1, borderBottomColor: COLORES.borde },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActivo: { borderBottomWidth: 2, borderBottomColor: COLORES.primario },
  tabTexto: { fontSize: 14, color: COLORES.textoSecundario },
  tabTextoActivo: { color: COLORES.primario, fontWeight: '700' },
  bannerSinConexion: {
    backgroundColor: COLORES.secundarioClaro, marginHorizontal: 12, marginTop: 8,
    padding: 10, borderRadius: 8,
  },
  bannerTexto: { fontSize: 13, color: COLORES.texto, textAlign: 'center' },
  lista: { padding: 12, gap: 12 },
  tarjeta: {
    backgroundColor: COLORES.blanco, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: COLORES.borde, gap: 6,
  },
  badge: {
    backgroundColor: COLORES.secundario, borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start',
  },
  badgeApp: { backgroundColor: COLORES.primario },
  badgeTexto: { color: COLORES.blanco, fontSize: 12, fontWeight: '700' },
  titulo: { fontSize: 17, fontWeight: '700', color: COLORES.texto },
  detalle: { fontSize: 14, color: COLORES.textoSecundario },
  hasta: { fontSize: 13, color: COLORES.advertencia, fontWeight: '600' },
  textoError: { color: COLORES.error, fontSize: 15, textAlign: 'center', marginBottom: 16 },
  botonReintentar: { backgroundColor: COLORES.primario, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  botonReintentarTexto: { color: COLORES.blanco, fontWeight: '600' },
  textoVacio: { color: COLORES.textoSecundario, fontSize: 15 },
});