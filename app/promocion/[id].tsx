import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Promocion } from '../../src/tipos';
import { obtenerPromocion, usarPromocion } from '../../src/servicios/promocionesServicio';
import { COLORES } from '../../src/constantes/colores';
import { useAuth } from '../../src/hooks/useAuth';

export default function DetallePromoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { usuario } = useAuth();
  const [promo, setPromo] = useState<Promocion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [usandoPromo, setUsandoPromo] = useState(false);

  useEffect(() => { if (id) cargar(); }, [id]);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const data = await obtenerPromocion(id);
      setPromo(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  async function handleUsarPromo() {
    if (!usuario) {
      Alert.alert('Iniciá sesión', 'Necesitás una cuenta para usar esta promoción.');
      return;
    }
    setUsandoPromo(true);
    try {
      const uso = await usarPromocion(id);
      setCodigo(uso.codigo);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setUsandoPromo(false);
    }
  }

  if (cargando) return (
    <View style={estilos.centrado}>
      <ActivityIndicator size="large" color={COLORES.primario} />
    </View>
  );

  if (error || !promo) return (
    <View style={estilos.centrado}>
      <Text style={estilos.textoError}>{error ?? 'No se encontró la promoción.'}</Text>
    </View>
  );

  const desde = new Date(promo.desde).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
  const hasta = new Date(promo.hasta).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });

  return (
    <ScrollView style={estilos.contenedor}>
      <View style={estilos.encabezado}>
        {promo.descuento && (
          <View style={estilos.badge}>
            <Text style={estilos.badgeTexto}>{promo.descuento}% OFF</Text>
          </View>
        )}
        <Text style={estilos.titulo}>{promo.titulo}</Text>
        <Text style={estilos.fechas}>Del {desde} al {hasta}</Text>
      </View>

      <View style={estilos.seccion}>
        <Text style={estilos.seccionTitulo}>Condiciones</Text>
        <Text style={estilos.detalle}>{promo.detalle}</Text>
      </View>

      {promo.soloApp && (
        <View style={estilos.seccion}>
          {codigo ? (
            <>
              <Text style={estilos.seccionTitulo}>Tu código</Text>
              <View style={estilos.codigoBox}>
                <Text style={estilos.codigoTexto}>{codigo}</Text>
              </View>
              <Text style={estilos.codigoInfo}>Mostrá este código en el mostrador</Text>
            </>
          ) : (
            <TouchableOpacity
              style={[estilos.boton, usandoPromo && estilos.botonDeshabilitado]}
              onPress={handleUsarPromo}
              disabled={usandoPromo}
            >
              {usandoPromo ? (
                <ActivityIndicator color={COLORES.blanco} />
              ) : (
                <Text style={estilos.botonTexto}>Mostrar mi código</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  encabezado: { backgroundColor: COLORES.primario, padding: 24, gap: 8 },
  badge: { backgroundColor: COLORES.secundario, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 14 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: COLORES.blanco },
  fechas: { fontSize: 14, color: COLORES.primarioClaro },
  seccion: { backgroundColor: COLORES.blanco, margin: 12, borderRadius: 12, padding: 16, gap: 10 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: COLORES.texto },
  detalle: { fontSize: 15, color: COLORES.texto, lineHeight: 22 },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 16, alignItems: 'center' },
  botonDeshabilitado: { opacity: 0.6 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  codigoBox: { backgroundColor: COLORES.fondo, borderRadius: 10, padding: 20, alignItems: 'center', borderWidth: 2, borderColor: COLORES.primario, borderStyle: 'dashed' },
  codigoTexto: { fontSize: 24, fontWeight: 'bold', color: COLORES.primario, letterSpacing: 4 },
  codigoInfo: { fontSize: 13, color: COLORES.textoSecundario, textAlign: 'center' },
  textoError: { color: COLORES.error, fontSize: 15 },
});