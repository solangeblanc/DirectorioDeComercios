import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { obtenerFavoritos } from '../src/servicios/favoritosServicio';
import { Comercio } from '../src/tipos';
import { textoEstado } from '../src/utils/horarios';
import { COLORES } from '../src/constantes/colores';

export default function FavoritosScreen() {
  const { usuario } = useAuth();
  const [comercios, setComercios] = useState<Comercio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const idsFavoritos = usuario?.favoritos ?? [];
  // Cambia sólo cuando cambia la lista, así no se vuelve a pedir en cada render.
  const clave = idsFavoritos.join(',');

  useEffect(() => {
    cargar();
  }, [clave]);

  async function cargar() {
    if (!usuario) {
      setCargando(false);
      return;
    }
    setError(null);
    try {
      const datos = await obtenerFavoritos(idsFavoritos);
      // Un comercio dado de baja no se muestra.
      setComercios(datos.filter((c) => c.activo));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }

  // Sin cuenta, la pantalla no tiene sentido: se pide ingresar.
  if (!usuario) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>Ingresá para ver tus comercios favoritos.</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => router.push('/(auth)/login')}>
          <Text style={estilos.botonTexto}>Ingresar</Text>
        </TouchableOpacity>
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

  if (error) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.textoError}>{error}</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => { setCargando(true); cargar(); }}>
          <Text style={estilos.botonTexto}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <FlatList
      style={estilos.contenedor}
      contentContainerStyle={comercios.length === 0 ? estilos.centrado : estilos.lista}
      data={comercios}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true);
            cargar();
          }}
          tintColor={COLORES.primario}
        />
      }
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <Text style={estilos.vacioIcono}>♡</Text>
          <Text style={estilos.texto}>
            Todavía no tenés favoritos. Tocá el corazón en la ficha de un comercio para guardarlo.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={estilos.tarjeta}
          onPress={() => router.push(`/comercio/${item.id}`)}
        >
          <View style={estilos.tarjetaInfo}>
            <Text style={estilos.nombre}>{item.nombre}</Text>
            <Text style={estilos.direccion}>📍 {item.direccion}</Text>
            <Text style={estilos.estado}>{textoEstado(item.horarios)}</Text>
          </View>
          <Text style={estilos.puntaje}>★ {item.puntaje.toFixed(1)}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  lista: { padding: 12, gap: 8 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  vacio: { alignItems: 'center', gap: 12, padding: 24 },
  vacioIcono: { fontSize: 48, color: COLORES.textoSecundario },
  texto: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center' },
  textoError: { fontSize: 15, color: COLORES.error, textAlign: 'center' },
  boton: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    paddingHorizontal: 24, paddingVertical: 14,
  },
  botonTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 15 },
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORES.blanco, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: COLORES.borde,
  },
  tarjetaInfo: { flex: 1, gap: 4 },
  nombre: { fontSize: 16, fontWeight: 'bold', color: COLORES.texto },
  direccion: { fontSize: 13, color: COLORES.textoSecundario },
  estado: { fontSize: 13, fontWeight: '600', color: COLORES.exito },
  puntaje: { fontSize: 15, fontWeight: '700', color: COLORES.estrellas, marginLeft: 12 },
});