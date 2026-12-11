import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { obtenerRubros } from '../src/servicios/comerciosServicio';
import { actualizarYo } from '../src/servicios/yoServicio';
import { Rubro } from '../src/tipos';
import { COLORES } from '../src/constantes/colores';

export default function RubrosInteresScreen() {
  const { usuario, actualizarUsuario } = useAuth();
  const [rubros, setRubros] = useState<Rubro[]>([]);
  const [seleccion, setSeleccion] = useState<string[]>(usuario?.rubrosDeInteres ?? []);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cargar();
  }, []);

  async function cargar() {
    setError(null);
    try {
      setRubros(await obtenerRubros());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  function alternar(id: string) {
    setSeleccion((previa) =>
      previa.includes(id) ? previa.filter((x) => x !== id) : [...previa, id]
    );
  }

  async function guardar() {
    setGuardando(true);
    try {
      const actualizado = await actualizarYo({ rubrosDeInteres: seleccion });
      actualizarUsuario(actualizado);
      Alert.alert('Listo', 'Guardamos tus rubros de interés.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>Ingresá para elegir tus rubros de interés.</Text>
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
    <View style={estilos.contenedor}>
      <Text style={estilos.ayuda}>
        Te avisamos cuando haya una promoción nueva en estos rubros.
      </Text>

      <FlatList
        data={rubros}
        keyExtractor={(r) => r.id}
        contentContainerStyle={estilos.lista}
        renderItem={({ item }) => {
          const elegido = seleccion.includes(item.id);
          return (
            <TouchableOpacity
              style={[estilos.fila, elegido && estilos.filaElegida]}
              onPress={() => alternar(item.id)}
            >
              <Text style={estilos.nombre}>{item.nombre}</Text>
              <View style={[estilos.check, elegido && estilos.checkElegido]}>
                {elegido && <Text style={estilos.checkTexto}>✓</Text>}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <View style={estilos.pie}>
        <TouchableOpacity
          style={[estilos.boton, guardando && estilos.botonDeshabilitado]}
          onPress={guardar}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.botonTexto}>Guardar ({seleccion.length})</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: COLORES.fondo },
  texto: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center' },
  textoError: { fontSize: 15, color: COLORES.error, textAlign: 'center' },
  ayuda: { fontSize: 14, color: COLORES.textoSecundario, padding: 16, paddingBottom: 8 },
  lista: { paddingHorizontal: 12, paddingBottom: 12, gap: 8 },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORES.blanco, padding: 16, borderRadius: 12,
    borderWidth: 1, borderColor: COLORES.borde,
  },
  filaElegida: { borderColor: COLORES.primario },
  nombre: { fontSize: 16, color: COLORES.texto },
  check: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 2,
    borderColor: COLORES.borde, justifyContent: 'center', alignItems: 'center',
  },
  checkElegido: { backgroundColor: COLORES.primario, borderColor: COLORES.primario },
  checkTexto: { color: COLORES.blanco, fontWeight: 'bold' },
  pie: { padding: 16, borderTopWidth: 1, borderTopColor: COLORES.borde, backgroundColor: COLORES.blanco },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, padding: 16, alignItems: 'center' },
  botonDeshabilitado: { opacity: 0.6 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
});