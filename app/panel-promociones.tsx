import { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Promocion } from '../src/tipos';
import { obtenerMisPromociones, darDeBajaPromocion } from '../src/servicios/panelServicio';
import { COLORES } from '../src/constantes/colores';

type Estado = 'vigente' | 'vencida' | 'baja';

function estadoDe(p: Promocion): Estado {
  if (!p.activa) return 'baja';
  if (new Date(p.hasta).getTime() <= Date.now()) return 'vencida';
  return 'vigente';
}

const ETIQUETA: Record<Estado, string> = {
  vigente: 'Vigente',
  vencida: 'Vencida',
  baja: 'Dada de baja',
};

const COLOR_ESTADO: Record<Estado, string> = {
  vigente: COLORES.exito,
  vencida: COLORES.textoSecundario,
  baja: COLORES.error,
};

export default function PanelPromocionesScreen() {
  const [promos, setPromos] = useState<Promocion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cargar(desdeRefresh = false) {
    if (desdeRefresh) setRefrescando(true);
    setError(null);
    try {
      setPromos(await obtenerMisPromociones());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }

  // Se recarga cada vez que la pantalla vuelve a estar visible, por ejemplo al volver de crear o editar.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  function confirmarBaja(p: Promocion) {
    Alert.alert(
      'Dar de baja',
      `¿Querés dar de baja "${p.titulo}"? Los vecinos ya no la van a ver.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Dar de baja',
          style: 'destructive',
          onPress: async () => {
            try {
              await darDeBajaPromocion(p.id);
              cargar();
            } catch (e: any) {
              Alert.alert('No se pudo dar de baja', e.message);
            }
          },
        },
      ]
    );
  }

  function renderPromo({ item }: { item: Promocion }) {
    const estado = estadoDe(item);
    const hasta = new Date(item.hasta).toLocaleDateString('es-AR', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
    return (
      <View style={estilos.tarjeta}>
        <View style={estilos.cabecera}>
          <Text style={estilos.titulo}>{item.titulo}</Text>
          <Text style={[estilos.estado, { color: COLOR_ESTADO[estado] }]}>
            {ETIQUETA[estado]}
          </Text>
        </View>

        <Text style={estilos.info}>
          Hasta el {hasta} · {item.usos} {item.usos === 1 ? 'uso' : 'usos'}
        </Text>
        {item.descuento !== null && (
          <Text style={estilos.info}>{item.descuento}% de descuento</Text>
        )}
        {item.soloApp && <Text style={estilos.info}>Sólo con la app</Text>}

        {/* La API sólo deja editar y dar de baja las promociones que todavía están vigentes. */}
        {estado === 'vigente' && (
          <View style={estilos.acciones}>
            <TouchableOpacity
              style={estilos.botonSecundario}
              onPress={() => router.push({ pathname: '/panel-promocion', params: { id: item.id } })}
            >
              <Text style={estilos.botonSecundarioTexto}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={estilos.botonPeligro} onPress={() => confirmarBaja(item)}>
              <Text style={estilos.botonPeligroTexto}>Dar de baja</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.barra}>
        <TouchableOpacity style={estilos.botonPrincipal} onPress={() => router.push('/panel-promocion')}>
          <Text style={estilos.botonPrincipalTexto}>+ Nueva promoción</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={estilos.centrado}>
          <Text style={estilos.textoError}>{error}</Text>
          <TouchableOpacity style={estilos.botonPrincipal} onPress={() => cargar()}>
            <Text style={estilos.botonPrincipalTexto}>Reintentar</Text>
          </TouchableOpacity>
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
              onRefresh={() => cargar(true)}
              colors={[COLORES.primario]}
            />
          }
          ListEmptyComponent={
            <View style={estilos.centrado}>
              <Text style={estilos.textoVacio}>
                Todavía no cargaste promociones. Tocá "Nueva promoción" para empezar.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  barra: { padding: 12, backgroundColor: COLORES.blanco, borderBottomWidth: 1, borderBottomColor: COLORES.borde },
  botonPrincipal: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 14, alignItems: 'center' },
  botonPrincipalTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 15 },
  lista: { padding: 12, gap: 10 },
  tarjeta: {
    backgroundColor: COLORES.blanco, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: COLORES.borde, gap: 4,
  },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  titulo: { fontSize: 16, fontWeight: '700', color: COLORES.texto, flexShrink: 1 },
  estado: { fontSize: 12, fontWeight: '700' },
  info: { fontSize: 13, color: COLORES.textoSecundario },
  acciones: { flexDirection: 'row', gap: 8, marginTop: 10 },
  botonSecundario: {
    flex: 1, borderRadius: 8, padding: 10, alignItems: 'center',
    borderWidth: 1, borderColor: COLORES.primario,
  },
  botonSecundarioTexto: { color: COLORES.primario, fontWeight: '600' },
  botonPeligro: {
    flex: 1, borderRadius: 8, padding: 10, alignItems: 'center',
    borderWidth: 1, borderColor: COLORES.error,
  },
  botonPeligroTexto: { color: COLORES.error, fontWeight: '600' },
  textoError: { color: COLORES.error, fontSize: 15, textAlign: 'center' },
  textoVacio: { color: COLORES.textoSecundario, fontSize: 15, textAlign: 'center' },
});