import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { crearResena, editarResena } from '../../src/servicios/resenasServicio';
import { encolarResena } from '../../src/persistencia/colaResenas';
import { COLORES } from '../../src/constantes/colores';

type Estrellas = 1 | 2 | 3 | 4 | 5;

const MAXIMO_CARACTERES = 1000;

export default function EscribirResenaScreen() {
  const { id, resenaId, estrellas: estrellasInicial, comentario: comentarioInicial } =
    useLocalSearchParams<{
      id: string;
      resenaId?: string;
      estrellas?: string;
      comentario?: string;
    }>();

  const editando = !!resenaId;

  const [estrellas, setEstrellas] = useState<Estrellas>(
    editando ? ((Number(estrellasInicial) || 5) as Estrellas) : 5
  );
  const [comentario, setComentario] = useState(editando ? (comentarioInicial ?? '') : '');
  const [enviando, setEnviando] = useState(false);

  const comentarioLimpio = comentario.trim();
  const puedeEnviar =
    comentarioLimpio.length > 0 &&
    comentarioLimpio.length <= MAXIMO_CARACTERES &&
    !enviando;

  async function enviar() {
    if (!puedeEnviar) return;
    setEnviando(true);
    try {
      if (editando && resenaId) {
        await editarResena(resenaId, { estrellas, comentario: comentarioLimpio });
        Alert.alert('Listo', 'Tu reseña se actualizó.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await crearResena(id, { estrellas, comentario: comentarioLimpio });
        Alert.alert('¡Gracias!', 'Tu reseña ya está publicada.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e: any) {
      // Sin conexión: al crear, la reseña se guarda y se sube después.
      if (!editando && e.sinRespuesta) {
        await encolarResena({ comercioId: id, estrellas, comentario: comentarioLimpio });
        Alert.alert(
          'Guardada sin conexión',
          'Tu reseña se va a publicar cuando vuelva la conexión.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
        return;
      }
      // Si la API respondió con un error, por ejemplo "Ya dejaste una reseña para este comercio.", lo mostramos tal cual.
      Alert.alert('No se pudo publicar', e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={estilos.scroll} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo}>
          {editando ? 'Editá tu reseña' : '¿Cómo fue tu experiencia?'}
        </Text>

        <Text style={estilos.etiqueta}>Puntuación</Text>
        <View style={estilos.estrellasFila}>
          {([1, 2, 3, 4, 5] as Estrellas[]).map((n) => (
            <TouchableOpacity key={n} onPress={() => setEstrellas(n)} style={estilos.estrellaBoton}>
              <Text style={[estilos.estrella, n <= estrellas && estilos.estrellaActiva]}>
                {n <= estrellas ? '★' : '☆'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={estilos.etiqueta}>Comentario</Text>
        <TextInput
          style={estilos.input}
          value={comentario}
          onChangeText={setComentario}
          placeholder="Contá qué te pareció el comercio"
          placeholderTextColor={COLORES.textoSecundario}
          multiline
          textAlignVertical="top"
          maxLength={MAXIMO_CARACTERES}
        />
        <Text style={estilos.contador}>
          {comentario.length}/{MAXIMO_CARACTERES}
        </Text>

        <TouchableOpacity
          style={[estilos.boton, !puedeEnviar && estilos.botonDeshabilitado]}
          onPress={enviar}
          disabled={!puedeEnviar}
        >
          <Text style={estilos.botonTexto}>
            {enviando
              ? 'Guardando…'
              : editando
                ? 'Guardar cambios'
                : 'Publicar reseña'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={estilos.cancelar} onPress={() => router.back()}>
          <Text style={estilos.cancelarTexto}>Cancelar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  scroll: { padding: 24, gap: 8 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: COLORES.texto, marginBottom: 8 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 12 },
  estrellasFila: { flexDirection: 'row', gap: 4, marginVertical: 8 },
  estrellaBoton: { padding: 4 },
  estrella: { fontSize: 36, color: COLORES.borde },
  estrellaActiva: { color: COLORES.estrellas },
  input: {
    backgroundColor: COLORES.blanco, borderWidth: 1, borderColor: COLORES.borde,
    borderRadius: 10, padding: 14, fontSize: 16, color: COLORES.texto,
    minHeight: 140,
  },
  contador: { alignSelf: 'flex-end', fontSize: 12, color: COLORES.textoSecundario },
  boton: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 16,
  },
  botonDeshabilitado: { opacity: 0.5 },
  botonTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  cancelar: { alignItems: 'center', padding: 12 },
  cancelarTexto: { color: COLORES.textoSecundario, fontSize: 15 },
});