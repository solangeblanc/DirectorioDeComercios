import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { COLORES } from '../../src/constantes/colores';

export default function RegistroScreen() {
  const { registro } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);

  async function handleRegistro() {
    if (!nombre || !email || !contrasena) {
      Alert.alert('Error', 'Completá todos los campos.');
      return;
    }
    if (contrasena.length < 8) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setCargando(true);
    try {
      await registro(nombre.trim(), email.trim(), contrasena);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Error al registrarse', e.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={estilos.scroll}>
        <View style={estilos.encabezado}>
          <Text style={estilos.titulo}>Crear cuenta</Text>
          <Text style={estilos.subtitulo}>Es gratis y tarda un minuto</Text>
        </View>

        <View style={estilos.formulario}>
          <Text style={estilos.etiqueta}>Nombre</Text>
          <TextInput
            style={estilos.input}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Tu nombre"
            placeholderTextColor={COLORES.textoSecundario}
          />

          <Text style={estilos.etiqueta}>Email</Text>
          <TextInput
            style={estilos.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="tu@email.com"
            placeholderTextColor={COLORES.textoSecundario}
          />

          <Text style={estilos.etiqueta}>Contraseña</Text>
          <TextInput
            style={estilos.input}
            value={contrasena}
            onChangeText={setContrasena}
            secureTextEntry
            placeholder="Mínimo 8 caracteres"
            placeholderTextColor={COLORES.textoSecundario}
          />

          <TouchableOpacity
            style={[estilos.boton, cargando && estilos.botonDeshabilitado]}
            onPress={handleRegistro}
            disabled={cargando}
          >
            {cargando ? (
              <ActivityIndicator color={COLORES.blanco} />
            ) : (
              <Text style={estilos.botonTexto}>Registrarme</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.botonSecundario}
            onPress={() => router.back()}
          >
            <Text style={estilos.botonSecundarioTexto}>
              ¿Ya tenés cuenta? Ingresá
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.primario },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  encabezado: { alignItems: 'center', marginBottom: 40 },
  titulo: { fontSize: 32, fontWeight: 'bold', color: COLORES.blanco },
  subtitulo: { fontSize: 16, color: COLORES.primarioClaro, marginTop: 8 },
  formulario: {
    backgroundColor: COLORES.blanco, borderRadius: 16, padding: 24, gap: 8,
  },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: COLORES.borde, borderRadius: 10,
    padding: 14, fontSize: 16, color: COLORES.texto, backgroundColor: COLORES.fondo,
  },
  boton: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 16,
  },
  botonDeshabilitado: { opacity: 0.6 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  botonSecundario: { alignItems: 'center', padding: 12 },
  botonSecundarioTexto: { color: COLORES.primario, fontSize: 15 },
});