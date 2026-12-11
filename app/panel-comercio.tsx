import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { COLORES } from '../src/constantes/colores';

export default function PanelComercioScreen() {
  const { usuario } = useAuth();

  if (!usuario || usuario.rol !== 'comercio') {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>Esta pantalla es sólo para cuentas de comercio.</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => router.back()}>
          <Text style={estilos.botonTexto}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.encabezado}>
        <Text style={estilos.bienvenida}>Hola, {usuario.nombre}</Text>
        <Text style={estilos.subtitulo}>Panel de tu comercio</Text>
      </View>

      <View style={estilos.opciones}>
        <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/panel-ficha')}>
          <Text style={estilos.opcionTexto}>🏪 Ficha del comercio</Text>
          <Text style={estilos.opcionFlecha}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/panel-vacaciones')}>
          <Text style={estilos.opcionTexto}>🌴 Cierre por vacaciones</Text>
          <Text style={estilos.opcionFlecha}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/panel-promociones')}>
          <Text style={estilos.opcionTexto}>🏷️ Mis promociones</Text>
          <Text style={estilos.opcionFlecha}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/panel-resenas')}>
          <Text style={estilos.opcionTexto}>⭐ Reseñas de mi comercio</Text>
          <Text style={estilos.opcionFlecha}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={estilos.opcion} onPress={() => router.push('/escanear')}>
          <Text style={estilos.opcionTexto}>📷 Escanear código de cliente</Text>
          <Text style={estilos.opcionFlecha}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: COLORES.fondo },
  texto: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center' },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 14 },
  botonTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 15 },
  encabezado: { backgroundColor: COLORES.primario, padding: 24, gap: 4 },
  bienvenida: { fontSize: 22, fontWeight: 'bold', color: COLORES.blanco },
  subtitulo: { fontSize: 14, color: COLORES.primarioClaro },
  opciones: { padding: 16, gap: 8 },
  opcion: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORES.blanco, padding: 18, borderRadius: 12,
    borderWidth: 1, borderColor: COLORES.borde,
  },
  opcionTexto: { fontSize: 16, color: COLORES.texto },
  opcionFlecha: { fontSize: 20, color: COLORES.textoSecundario },
});