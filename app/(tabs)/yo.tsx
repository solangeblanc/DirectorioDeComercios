import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Switch } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { COLORES } from '../../src/constantes/colores';
import {
  biometriaDisponible,
  biometriaActiva,
  setBiometriaActiva,
} from '../../src/servicios/biometria';
import { actualizarYo } from '../../src/servicios/yoServicio';
import { cancelarAvisos } from '../../src/notificaciones/avisos';

export default function YoScreen() {
  const { usuario, logout, actualizarUsuario } = useAuth();
  const [bloqueoDisponible, setBloqueoDisponible] = useState(false);
  const [bloqueoActivo, setBloqueoActivo] = useState(false);

  useEffect(() => {
    biometriaDisponible().then(setBloqueoDisponible);
    biometriaActiva().then(setBloqueoActivo);
  }, []);

  async function cambiarBloqueo(valor: boolean) {
    await setBiometriaActiva(valor);
    setBloqueoActivo(valor);
  }

  async function cambiarAvisos(valor: boolean) {
    try {
      const actualizado = await actualizarYo({ avisosActivos: valor });
      actualizarUsuario(actualizado);
      // Al apagar los avisos, se borran también los que ya estaban programados.
      if (!valor) await cancelarAvisos();
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e.message);
    }
  }

  async function handleLogout() {
    Alert.alert('Cerrar sesión', '¿Querés salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          await cancelarAvisos().catch(() => {});
          await logout();
          // Al cerrar sesión, el bloqueo deja de tener sentido.
          await setBiometriaActiva(false);
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  if (!usuario) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.titulo}>¡Hola!</Text>
        <Text style={estilos.subtitulo}>Ingresá para guardar favoritos y usar promociones</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => router.push('/(auth)/login')}>
          <Text style={estilos.botonTexto}>Ingresar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={estilos.botonSecundario} onPress={() => router.push('/(auth)/registro')}>
          <Text style={estilos.botonSecundarioTexto}>Crear cuenta</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.perfil}>
        <View style={estilos.avatar}>
          <Text style={estilos.avatarTexto}>{usuario.nombre.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={estilos.nombre}>{usuario.nombre}</Text>
        <Text style={estilos.email}>{usuario.email}</Text>
        <View style={[estilos.rolBadge, usuario.rol === 'comercio' && estilos.rolBadgeComercio]}>
          <Text style={estilos.rolTexto}>
            {usuario.rol === 'comercio' ? '🏪 Comercio' : '👤 Vecino'}
          </Text>
        </View>
      </View>

      <View style={estilos.opciones}>
        {usuario.rol === 'comercio' && (
          <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/panel-comercio')}>
            <Text style={estilos.opcionTexto}>🏪 Panel de mi comercio</Text>
            <Text style={estilos.opcionFlecha}>›</Text>
          </TouchableOpacity>
        )}

        {usuario.rol === 'vecino' && (
          <>
            <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/favoritos')}>
              <Text style={estilos.opcionTexto}>❤️ Mis favoritos</Text>
              <Text style={estilos.opcionFlecha}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/mis-codigos')}>
              <Text style={estilos.opcionTexto}>🏷️ Mis promociones</Text>
              <Text style={estilos.opcionFlecha}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/rubros-interes')}>
              <Text style={estilos.opcionTexto}>🛍️ Rubros de interés</Text>
              <Text style={estilos.opcionFlecha}>›</Text>
            </TouchableOpacity>

            <View style={estilos.opcion}>
              <Text style={estilos.opcionTexto}>🔔 Recibir avisos</Text>
              <Switch
                value={usuario.avisosActivos}
                onValueChange={cambiarAvisos}
                trackColor={{ true: COLORES.primario }}
              />
            </View>
          </>
        )}

        {bloqueoDisponible && (
          <View style={estilos.opcion}>
            <Text style={estilos.opcionTexto}>🔒 Pedir bloqueo al abrir</Text>
            <Switch
              value={bloqueoActivo}
              onValueChange={cambiarBloqueo}
              trackColor={{ true: COLORES.primario }}
            />
          </View>
        )}

        <TouchableOpacity style={[estilos.opcion, estilos.opcionCerrar]} onPress={handleLogout}>
          <Text style={[estilos.opcionTexto, { color: COLORES.error }]}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: COLORES.texto, marginBottom: 8 },
  subtitulo: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center', marginBottom: 24 },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 16, width: '100%', alignItems: 'center', marginBottom: 12 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  botonSecundario: { padding: 12 },
  botonSecundarioTexto: { color: COLORES.primario, fontSize: 15 },
  perfil: { backgroundColor: COLORES.primario, alignItems: 'center', padding: 32, gap: 8 },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORES.blanco, justifyContent: 'center', alignItems: 'center',
  },
  avatarTexto: { fontSize: 32, fontWeight: 'bold', color: COLORES.primario },
  nombre: { fontSize: 22, fontWeight: 'bold', color: COLORES.blanco },
  email: { fontSize: 14, color: COLORES.primarioClaro },
  rolBadge: {
    backgroundColor: COLORES.primarioClaro, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 4,
  },
  rolBadgeComercio: { backgroundColor: COLORES.secundarioClaro },
  rolTexto: { fontSize: 13, fontWeight: '600', color: COLORES.texto },
  opciones: { padding: 16, gap: 2 },
  opcion: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORES.blanco, padding: 18, borderRadius: 12,
    borderWidth: 1, borderColor: COLORES.borde, marginBottom: 8,
  },
  opcionTexto: { fontSize: 16, color: COLORES.texto },
  opcionFlecha: { fontSize: 20, color: COLORES.textoSecundario },
  opcionCerrar: { borderColor: COLORES.error + '30' },
});