import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/contextos/AuthContext';
import { verificarIdentidad } from '../src/servicios/biometria';
import { COLORES } from '../src/constantes/colores';

export default function Bloqueo() {
  const { logout } = useAuth();
  const [fallo, setFallo] = useState(false);

  async function intentar() {
    setFallo(false);
    const ok = await verificarIdentidad();
    if (ok) router.replace('/(tabs)');
    else setFallo(true);
  }

  async function usarContrasena() {
    await logout();
    router.replace('/(auth)/login');
  }

  useEffect(() => {
    intentar();
  }, []);

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>Directorio de Comercios</Text>
      {fallo && <Text style={estilos.aviso}>No pudimos confirmar tu identidad.</Text>}
      <TouchableOpacity style={estilos.boton} onPress={intentar}>
        <Text style={estilos.botonTexto}>Intentar de nuevo</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={usarContrasena}>
        <Text style={estilos.enlace}>Usar contraseña</Text>
      </TouchableOpacity>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORES.fondo,
    gap: 16,
  },
  titulo: { fontSize: 22, fontWeight: 'bold', color: COLORES.texto },
  aviso: { color: COLORES.texto },
  boton: {
    backgroundColor: COLORES.primario,
    borderRadius: 10,
    padding: 16,
    minWidth: 220,
    alignItems: 'center',
  },
  botonTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 16 },
  enlace: { color: COLORES.primario, fontSize: 15, padding: 8 },
});