import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { COLORES } from '../../src/constantes/colores';
import {
  biometriaDisponible,
  biometriaActiva,
  setBiometriaActiva,
} from '../../src/servicios/biometria';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);

  async function handleLogin() {
    if (!email || !contrasena) {
      Alert.alert('Error', 'Completá todos los campos.');
      return;
    }
    setCargando(true);
    try {
      await login(email.trim(), contrasena);
      const ofrecerBiometria =
        (await biometriaDisponible()) && !(await biometriaActiva());
      if (ofrecerBiometria) {
        Alert.alert(
          'Entrar con huella o rostro',
          '¿Querés usarlo la próxima vez que abras la app?',
          [
            {
              text: 'Ahora no',
              style: 'cancel',
              onPress: () => router.replace('/(tabs)'),
            },
            {
              text: 'Activar',
              onPress: async () => {
                await setBiometriaActiva(true);
                router.replace('/(tabs)');
              },
            },
          ]
        );
        return;
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Error al ingresar', e.message);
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
          <Text style={estilos.titulo}>Directorio de{'\n'}Comercios</Text>
          <Text style={estilos.subtitulo}>Concepción del Uruguay</Text>
        </View>

        <View style={estilos.formulario}>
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
            placeholder="········"
            placeholderTextColor={COLORES.textoSecundario}
          />

          <TouchableOpacity
            style={[estilos.boton, cargando && estilos.botonDeshabilitado]}
            onPress={handleLogin}
            disabled={cargando}
          >
            {cargando ? (
              <ActivityIndicator color={COLORES.blanco} />
            ) : (
              <Text style={estilos.botonTexto}>Ingresar</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.botonSecundario}
            onPress={() => router.push('/(auth)/registro')}
          >
            <Text style={estilos.botonSecundarioTexto}>
              ¿No tenés cuenta? Registrate
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.botonSecundario}
            onPress={() => router.replace('/(tabs)')}
          >
            <Text style={estilos.botonSecundarioTexto}>
              Continuar sin cuenta →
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
  titulo: {
    fontSize: 32, fontWeight: 'bold', color: COLORES.blanco,
    textAlign: 'center', lineHeight: 38,
  },
  subtitulo: { fontSize: 16, color: COLORES.primarioClaro, marginTop: 8 },
  formulario: {
    backgroundColor: COLORES.blanco, borderRadius: 16,
    padding: 24, gap: 8,
  },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: COLORES.borde, borderRadius: 10,
    padding: 14, fontSize: 16, color: COLORES.texto,
    backgroundColor: COLORES.fondo,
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