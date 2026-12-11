import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { obtenerResenas, responderResena } from '../src/servicios/resenasServicio';
import { formatearFecha } from '../src/componentes/ListaResenas';
import { Resena } from '../src/tipos';
import { COLORES } from '../src/constantes/colores';

const MAX_RESPUESTA = 1000;

export default function PanelResenasScreen() {
  const { usuario } = useAuth();
  const comercioId = usuario?.rol === 'comercio' ? usuario.comercioId : null;

  const [resenas, setResenas] = useState<Resena[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [respondiendo, setRespondiendo] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (comercioId) cargar();
    else setCargando(false);
  }, [comercioId]);

  async function cargar(desdeRefresh = false) {
    if (!comercioId) return;
    if (desdeRefresh) setRefrescando(true);
    setError(null);
    try {
      const respuesta = await obtenerResenas(comercioId, 1, 50);
      setResenas(respuesta.datos);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }

  function empezarRespuesta(r: Resena) {
    setRespondiendo(r.id);
    setTexto('');
  }

  async function enviarRespuesta(r: Resena) {
    const limpio = texto.trim();
    if (!limpio) {
      Alert.alert('Falta la respuesta', 'Escribí una respuesta antes de publicarla.');
      return;
    }
    if (limpio.length > MAX_RESPUESTA) {
      Alert.alert('Respuesta muy larga', `La respuesta puede tener hasta ${MAX_RESPUESTA} letras.`);
      return;
    }

    Alert.alert(
      'Publicar respuesta',
      'Una vez publicada, la respuesta no se puede editar. ¿Querés publicarla?',
      [
        { text: 'Revisar', style: 'cancel' },
        {
          text: 'Publicar',
          onPress: async () => {
            setEnviando(true);
            try {
              const actualizada = await responderResena(r.id, limpio);
              setResenas((previas) => previas.map((x) => (x.id === r.id ? actualizada : x)));
              setRespondiendo(null);
              setTexto('');
            } catch (e: any) {
              Alert.alert('No se pudo responder', e.message);
            } finally {
              setEnviando(false);
            }
          },
        },
      ]
    );
  }

  if (!usuario || usuario.rol !== 'comercio' || !comercioId) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>Esta pantalla es sólo para cuentas de comercio.</Text>
        <TouchableOpacity style={estilos.botonPrincipal} onPress={() => router.back()}>
          <Text style={estilos.botonPrincipalTexto}>Volver</Text>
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

  const promedio =
    resenas.length > 0
      ? (resenas.reduce((suma, r) => suma + r.estrellas, 0) / resenas.length).toFixed(1)
      : null;

  function renderResena({ item }: { item: Resena }) {
    const respondida = item.respuesta !== null;
    const abierta = respondiendo === item.id;

    return (
      <View style={estilos.tarjeta}>
        <View style={estilos.cabecera}>
          <Text style={estilos.estrellas}>
            {'★'.repeat(item.estrellas)}{'☆'.repeat(5 - item.estrellas)}
          </Text>
          <Text style={estilos.fecha}>{formatearFecha(item.creadaEn)}</Text>
        </View>

        {item.reportada && (
          <Text style={estilos.reportada}>⚠️ Reportada por un vecino</Text>
        )}

        <Text style={estilos.comentario}>{item.comentario}</Text>

        {respondida && (
          <View style={estilos.respuestaBox}>
            <Text style={estilos.respuestaEtiqueta}>Tu respuesta</Text>
            <Text style={estilos.respuestaTexto}>{item.respuesta}</Text>
          </View>
        )}

        {!respondida && !abierta && (
          <TouchableOpacity style={estilos.botonResponder} onPress={() => empezarRespuesta(item)}>
            <Text style={estilos.botonResponderTexto}>Responder</Text>
          </TouchableOpacity>
        )}

        {!respondida && abierta && (
          <View style={estilos.formulario}>
            <TextInput
              style={estilos.input}
              value={texto}
              onChangeText={setTexto}
              placeholder="Escribí tu respuesta"
              placeholderTextColor={COLORES.textoSecundario}
              multiline
              textAlignVertical="top"
              maxLength={MAX_RESPUESTA}
            />
            <Text style={estilos.aviso}>La respuesta se publica una sola vez y no se puede editar.</Text>
            <View style={estilos.accionesFila}>
              <TouchableOpacity onPress={() => setRespondiendo(null)}>
                <Text style={estilos.cancelar}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[estilos.botonPrincipal, enviando && estilos.botonDeshabilitado]}
                onPress={() => enviarRespuesta(item)}
                disabled={enviando}
              >
                {enviando ? (
                  <ActivityIndicator color={COLORES.blanco} />
                ) : (
                  <Text style={estilos.botonPrincipalTexto}>Publicar respuesta</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.resumen}>
        <Text style={estilos.resumenPuntaje}>
          {promedio ? `★ ${promedio}` : 'Sin puntaje'}
        </Text>
        <Text style={estilos.resumenTexto}>
          {resenas.length} {resenas.length === 1 ? 'reseña' : 'reseñas'}
        </Text>
      </View>

      {error ? (
        <View style={estilos.centrado}>
          <Text style={estilos.textoError}>{error}</Text>
          <TouchableOpacity style={estilos.botonPrincipal} onPress={() => cargar()}>
            <Text style={estilos.botonPrincipalTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={resenas}
          keyExtractor={(item) => item.id}
          renderItem={renderResena}
          contentContainerStyle={estilos.lista}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={() => cargar(true)}
              colors={[COLORES.primario]}
            />
          }
          ListEmptyComponent={
            <View style={estilos.centrado}>
              <Text style={estilos.texto}>Todavía no hay reseñas para tu comercio.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  texto: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center' },
  textoError: { fontSize: 15, color: COLORES.error, textAlign: 'center' },
  resumen: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORES.primario, padding: 16,
  },
  resumenPuntaje: { fontSize: 20, fontWeight: 'bold', color: COLORES.blanco },
  resumenTexto: { fontSize: 14, color: COLORES.primarioClaro },
  lista: { padding: 12, gap: 10 },
  tarjeta: {
    backgroundColor: COLORES.blanco, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: COLORES.borde, gap: 8,
  },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  estrellas: { fontSize: 16, color: COLORES.estrellas, fontWeight: '700' },
  fecha: { fontSize: 12, color: COLORES.textoSecundario },
  reportada: { fontSize: 13, color: COLORES.error, fontWeight: '600' },
  comentario: { fontSize: 15, color: COLORES.texto, lineHeight: 21 },
  respuestaBox: {
    backgroundColor: COLORES.fondo, borderRadius: 8, padding: 10, gap: 2,
    borderLeftWidth: 3, borderLeftColor: COLORES.primario,
  },
  respuestaEtiqueta: { fontSize: 12, fontWeight: '700', color: COLORES.primario },
  respuestaTexto: { fontSize: 14, color: COLORES.texto },
  botonResponder: {
    alignSelf: 'flex-start', borderWidth: 1, borderColor: COLORES.primario,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8,
  },
  botonResponderTexto: { color: COLORES.primario, fontWeight: '600' },
  formulario: { gap: 8 },
  input: {
    backgroundColor: COLORES.fondo, borderWidth: 1, borderColor: COLORES.borde,
    borderRadius: 10, padding: 12, fontSize: 15, color: COLORES.texto, minHeight: 90,
  },
  aviso: { fontSize: 12, color: COLORES.textoSecundario },
  accionesFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cancelar: { color: COLORES.textoSecundario, fontSize: 15, padding: 8 },
  botonPrincipal: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    paddingHorizontal: 18, paddingVertical: 12, alignItems: 'center',
  },
  botonPrincipalTexto: { color: COLORES.blanco, fontWeight: '700', fontSize: 15 },
  botonDeshabilitado: { opacity: 0.6 },
});