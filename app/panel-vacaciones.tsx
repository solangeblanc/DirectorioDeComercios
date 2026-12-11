import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import apiClient from '../src/servicios/apiClient';
import { COLORES } from '../src/constantes/colores';

export default function PanelVacacionesScreen() {
  const [fecha, setFecha] = useState('');
  const [enviando, setEnviando] = useState(false);

  function fechaValida(): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const fin = new Date(`${fecha}T23:59:59-03:00`);
    return !isNaN(fin.getTime()) && fin.getTime() > Date.now();
  }

  async function cambiarCierre(valor: string | null, mensaje: string) {
    setEnviando(true);
    try {
      // Sólo se manda cerradoHasta: el resto de la ficha no se toca.
      await apiClient.patch('/mi-comercio', { cerradoHasta: valor });
      Alert.alert('Listo', mensaje, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setEnviando(false);
    }
  }

  function cerrar() {
    if (!fechaValida()) {
      Alert.alert(
        'Revisá la fecha',
        'Escribí el último día cerrado con formato AAAA-MM-DD, por ejemplo 2027-01-15. Tiene que ser una fecha futura.'
      );
      return;
    }
    Alert.alert(
      'Cerrar por vacaciones',
      `Tu comercio va a figurar cerrado hasta el ${fecha}. Los vecinos no van a ver tus horarios hasta esa fecha.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar',
          onPress: () => cambiarCierre(fecha, `Tu comercio figura cerrado hasta el ${fecha}.`),
        },
      ]
    );
  }

  function levantar() {
    Alert.alert('Levantar el cierre', '¿Querés que tu comercio vuelva a mostrar sus horarios?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Levantar',
        onPress: () => cambiarCierre(null, 'Tu comercio volvió a mostrar sus horarios.'),
      },
    ]);
  }

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>Cierre por vacaciones</Text>
      <Text style={estilos.texto}>
        Mientras dure el cierre, tu comercio figura cerrado para los vecinos y no se muestran sus horarios.
        Cuando termine la fecha, vuelven a verse solos.
      </Text>

      <Text style={estilos.etiqueta}>Último día cerrado</Text>
      <TextInput
        style={estilos.input}
        value={fecha}
        onChangeText={setFecha}
        placeholder="AAAA-MM-DD, por ejemplo 2027-01-15"
        placeholderTextColor={COLORES.textoSecundario}
        autoCapitalize="none"
        maxLength={10}
      />

      <TouchableOpacity
        style={[estilos.boton, enviando && estilos.botonDeshabilitado]}
        onPress={cerrar}
        disabled={enviando}
      >
        {enviando ? (
          <ActivityIndicator color={COLORES.blanco} />
        ) : (
          <Text style={estilos.botonTexto}>Cerrar por vacaciones</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={estilos.botonSecundario} onPress={levantar} disabled={enviando}>
        <Text style={estilos.botonSecundarioTexto}>Levantar el cierre ahora</Text>
      </TouchableOpacity>

      <TouchableOpacity style={estilos.cancelar} onPress={() => router.back()}>
        <Text style={estilos.cancelarTexto}>Volver</Text>
      </TouchableOpacity>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo, padding: 24, gap: 8 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: COLORES.texto },
  texto: { fontSize: 14, color: COLORES.textoSecundario, lineHeight: 20, marginBottom: 12 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 8 },
  input: {
    backgroundColor: COLORES.blanco, borderWidth: 1, borderColor: COLORES.borde,
    borderRadius: 10, padding: 14, fontSize: 16, color: COLORES.texto,
  },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 16 },
  botonDeshabilitado: { opacity: 0.6 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  botonSecundario: {
    borderWidth: 1, borderColor: COLORES.primario, borderRadius: 10,
    padding: 14, alignItems: 'center', marginTop: 8,
  },
  botonSecundarioTexto: { color: COLORES.primario, fontWeight: '600' },
  cancelar: { alignItems: 'center', padding: 12, marginTop: 8 },
  cancelarTexto: { color: COLORES.textoSecundario, fontSize: 15 },
});