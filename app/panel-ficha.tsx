import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, Switch,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Comercio } from '../src/tipos';
import {
  obtenerMiComercio, actualizarMiComercio, subirArchivo, CambiosComercio,
} from '../src/servicios/panelServicio';
import { COLORES } from '../src/constantes/colores';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const MEDIOS = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'debito', nombre: 'Débito' },
  { id: 'credito', nombre: 'Crédito' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'billetera_virtual', nombre: 'Billetera virtual' },
];

const MAX_FOTOS = 8;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

type Horario = Comercio['horarios'][number];
interface Tramo { abre: string; cierra: string; }
interface DiaForm { abierto: boolean; t1: Tramo; t2Activo: boolean; t2: Tramo; }
interface Coordenadas { latitud: number; longitud: number; }

function diasDesdeHorarios(horarios: Horario[]): DiaForm[] {
  return DIAS.map((_, dia) => {
    const tramos = horarios.filter((h) => h.dia === dia);
    return {
      abierto: tramos.length > 0,
      t1: tramos[0]
        ? { abre: tramos[0].abre, cierra: tramos[0].cierra }
        : { abre: '08:00', cierra: '12:00' },
      t2Activo: tramos.length > 1,
      t2: tramos[1]
        ? { abre: tramos[1].abre, cierra: tramos[1].cierra }
        : { abre: '16:30', cierra: '20:30' },
    };
  });
}

/** Convierte el formulario en la lista de horarios de la API. Devuelve el primer error que encuentra. */
function armarHorarios(dias: DiaForm[]): { error: string } | { horarios: Horario[] } {
  const horarios: Horario[] = [];
  for (let dia = 0; dia < dias.length; dia++) {
    const d = dias[dia];
    if (!d.abierto) continue;

    const tramos = d.t2Activo ? [d.t1, d.t2] : [d.t1];
    for (const t of tramos) {
      if (!HORA.test(t.abre) || !HORA.test(t.cierra)) {
        return { error: `${DIAS[dia]}: las horas tienen que tener el formato HH:MM, por ejemplo 08:00.` };
      }
      if (t.abre >= t.cierra) {
        return { error: `${DIAS[dia]}: el horario tiene que abrir antes de cerrar.` };
      }
    }
    if (d.t2Activo && d.t2.abre < d.t1.cierra) {
      return { error: `${DIAS[dia]}: el segundo tramo tiene que empezar después de que cierra el primero.` };
    }
    tramos.forEach((t) =>
      horarios.push({ dia: dia as Horario['dia'], abre: t.abre, cierra: t.cierra })
    );
  }
  return { horarios };
}

export default function PanelFichaScreen() {
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState<'foto' | 'video' | null>(null);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [direccion, setDireccion] = useState('');
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null);
  const [coordenadasCambiadas, setCoordenadasCambiadas] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [mediosDePago, setMediosDePago] = useState<string[]>([]);
  const [imagenes, setImagenes] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [dias, setDias] = useState<DiaForm[]>(diasDesdeHorarios([]));
  // Sólo se mandan horarios si el usuario los cambió en esta pantalla.
  const [horariosTocados, setHorariosTocados] = useState(false);

  // Reproductor del video de presentación. Se crea una sola vez y sigue a videoUrl.
  const player = useVideoPlayer(videoUrl, (p) => { p.loop = false; });

  useEffect(() => {
    obtenerMiComercio()
      .then((c) => {
        setNombre(c.nombre);
        setDescripcion(c.descripcion);
        setDireccion(c.direccion);
        setCoordenadas(c.coordenadas);
        setTelefono(c.telefono ?? '');
        setWhatsapp(c.whatsapp ?? '');
        setInstagram(c.instagram ?? '');
        setMediosDePago(c.mediosDePago);
        setImagenes(c.imagenes);
        setVideoUrl(c.videoUrl);
        setDias(diasDesdeHorarios(c.horarios));
      })
      .catch((e) => {
        Alert.alert('Error', e.message);
        router.back();
      })
      .finally(() => setCargando(false));
  }, []);

  function toggleMedio(id: string) {
    setMediosDePago((previos) =>
      previos.includes(id) ? previos.filter((m) => m !== id) : [...previos, id]
    );
  }

  function actualizarDia(indice: number, cambios: Partial<DiaForm>) {
    setHorariosTocados(true);
    setDias((previos) => previos.map((d, i) => (i === indice ? { ...d, ...cambios } : d)));
  }

  async function usarUbicacionActual() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Sin permiso',
          'Para usar tu ubicación, permitila en la configuración del teléfono.'
        );
        return;
      }
      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCoordenadas({
        latitud: posicion.coords.latitude,
        longitud: posicion.coords.longitude,
      });
      setCoordenadasCambiadas(true);
      Alert.alert('Ubicación tomada', 'Guardá la ficha para publicar el nuevo punto en el mapa.');
    } catch (e: any) {
      Alert.alert('No se pudo obtener la ubicación', e.message);
    }
  }

  async function agregarFoto() {
    if (imagenes.length >= MAX_FOTOS) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (res.canceled || !res.assets[0]) return;

    const foto = res.assets[0];
    setSubiendo('foto');
    try {
      const subida = await subirArchivo(
        foto.uri,
        foto.fileName ?? 'foto.jpg',
        foto.mimeType ?? 'image/jpeg'
      );
      setImagenes((previas) => [...previas, subida.url]);
    } catch (e: any) {
      Alert.alert('No se pudo subir la foto', e.message);
    } finally {
      setSubiendo(null);
    }
  }

  function quitarFoto(indice: number) {
    setImagenes((previas) => previas.filter((_, i) => i !== indice));
  }

  async function cargarVideo() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      videoMaxDuration: 30,
      quality: 0.6,
    });
    if (res.canceled || !res.assets[0]) return;

    const video = res.assets[0];
    setSubiendo('video');
    try {
      const subido = await subirArchivo(
        video.uri,
        video.fileName ?? 'presentacion.mp4',
        video.mimeType ?? 'video/mp4'
      );
      setVideoUrl(subido.url);
    } catch (e: any) {
      Alert.alert('No se pudo subir el video', e.message);
    } finally {
      setSubiendo(null);
    }
  }

  function validar(): string | null {
    if (!nombre.trim()) return 'Falta el nombre del comercio.';
    if (nombre.trim().length > 120) return 'El nombre puede tener hasta 120 letras.';
    if (!descripcion.trim()) return 'Falta la descripción.';
    if (descripcion.trim().length > 2000) return 'La descripción puede tener hasta 2000 letras.';
    if (!direccion.trim()) return 'Falta la dirección.';
    if (direccion.trim().length > 160) return 'La dirección puede tener hasta 160 letras.';
    if (telefono.trim().length > 40) return 'El teléfono es demasiado largo.';
    if (whatsapp.trim() && !/^\d{10,15}$/.test(whatsapp.trim())) {
      return 'El WhatsApp tiene que ser sólo números, con código de país. Por ejemplo: 5493442421000.';
    }
    if (instagram.trim() && !/^@[A-Za-z0-9._]{1,30}$/.test(instagram.trim())) {
      return 'El Instagram tiene que empezar con @, por ejemplo @eltornillo.';
    }
    return null;
  }

  async function guardar() {
    const problema = validar();
    if (problema) {
      Alert.alert('Revisá los datos', problema);
      return;
    }

    const cambios: CambiosComercio = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      direccion: direccion.trim(),
      telefono: telefono.trim() || null,
      whatsapp: whatsapp.trim() || null,
      instagram: instagram.trim() || null,
      mediosDePago,
      imagenes,
      videoUrl,
    };

    if (coordenadasCambiadas && coordenadas) {
      cambios.coordenadas = coordenadas;
    }

    if (horariosTocados) {
      const horariosArmados = armarHorarios(dias);
      if ('error' in horariosArmados) {
        Alert.alert('Revisá los horarios', horariosArmados.error);
        return;
      }
      cambios.horarios = horariosArmados.horarios;
    }

    setGuardando(true);
    try {
      await actualizarMiComercio(cambios);
      Alert.alert('Listo', 'Guardamos los cambios de tu ficha.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  return (
    <ScrollView style={estilos.contenedor} contentContainerStyle={estilos.formulario} keyboardShouldPersistTaps="handled">
      <Text style={estilos.seccion}>Datos</Text>

      <Text style={estilos.etiqueta}>Nombre del comercio</Text>
      <TextInput style={estilos.input} value={nombre} onChangeText={setNombre} maxLength={120} />

      <Text style={estilos.etiqueta}>Descripción</Text>
      <TextInput
        style={[estilos.input, estilos.inputGrande]}
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        textAlignVertical="top"
        maxLength={2000}
      />

      <Text style={estilos.etiqueta}>Dirección</Text>
      <TextInput style={estilos.input} value={direccion} onChangeText={setDireccion} maxLength={160} />

      <Text style={estilos.etiqueta}>Ubicación en el mapa</Text>
      <Text style={estilos.ayuda}>
        {coordenadas
          ? `Lat ${coordenadas.latitud.toFixed(5)}, Lng ${coordenadas.longitud.toFixed(5)}`
          : 'Sin ubicación cargada'}
      </Text>
      <TouchableOpacity style={estilos.botonSecundario} onPress={usarUbicacionActual}>
        <Text style={estilos.botonSecundarioTexto}>📍 Usar mi ubicación actual</Text>
      </TouchableOpacity>
      <Text style={estilos.ayuda}>Parate en la puerta del local para usar este botón.</Text>

      <Text style={estilos.etiqueta}>Teléfono</Text>
      <TextInput
        style={estilos.input}
        value={telefono}
        onChangeText={setTelefono}
        keyboardType="phone-pad"
        placeholder="Opcional"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={40}
      />

      <Text style={estilos.etiqueta}>WhatsApp</Text>
      <TextInput
        style={estilos.input}
        value={whatsapp}
        onChangeText={setWhatsapp}
        keyboardType="number-pad"
        placeholder="Sólo números, con código de país. Ej: 5493442421000"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={15}
      />

      <Text style={estilos.etiqueta}>Instagram</Text>
      <TextInput
        style={estilos.input}
        value={instagram}
        onChangeText={setInstagram}
        autoCapitalize="none"
        placeholder="@tu_usuario"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={31}
      />

      <Text style={estilos.seccion}>Medios de pago</Text>
      <View style={estilos.chips}>
        {MEDIOS.map((m) => {
          const activo = mediosDePago.includes(m.id);
          return (
            <TouchableOpacity
              key={m.id}
              style={[estilos.chip, activo && estilos.chipActivo]}
              onPress={() => toggleMedio(m.id)}
            >
              <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo]}>
                {activo ? '✓ ' : ''}{m.nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={estilos.seccion}>Fotos ({imagenes.length}/{MAX_FOTOS})</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.fotos}>
        {imagenes.map((url, i) => (
          <View key={url + i} style={estilos.fotoBox}>
            <Image source={{ uri: url }} style={estilos.foto} contentFit="cover" />
            <TouchableOpacity style={estilos.quitarFoto} onPress={() => quitarFoto(i)}>
              <Text style={estilos.quitarFotoTexto}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
        {imagenes.length < MAX_FOTOS && (
          <TouchableOpacity
            style={[estilos.agregarFoto, subiendo === 'foto' && estilos.botonDeshabilitado]}
            onPress={agregarFoto}
            disabled={subiendo !== null}
          >
            {subiendo === 'foto' ? (
              <ActivityIndicator color={COLORES.primario} />
            ) : (
              <Text style={estilos.agregarFotoTexto}>+ Foto</Text>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>

      <Text style={estilos.seccion}>Video de presentación</Text>
      <Text style={estilos.ayuda}>Hasta 30 segundos. Se muestra en la ficha del comercio.</Text>
      {videoUrl ? (
        <>
          <View style={estilos.filaVideo}>
            <Text style={estilos.videoCargado}>✓ Video cargado</Text>
            <TouchableOpacity onPress={() => setVideoUrl(null)}>
              <Text style={estilos.quitar}>Quitar</Text>
            </TouchableOpacity>
          </View>
          <VideoView player={player} style={estilos.videoPreview} nativeControls contentFit="contain" />
        </>
      ) : null}
      <TouchableOpacity
        style={[estilos.botonSecundario, subiendo === 'video' && estilos.botonDeshabilitado]}
        onPress={cargarVideo}
        disabled={subiendo !== null}
      >
        {subiendo === 'video' ? (
          <ActivityIndicator color={COLORES.primario} />
        ) : (
          <Text style={estilos.botonSecundarioTexto}>{videoUrl ? 'Reemplazar video' : 'Subir video'}</Text>
        )}
      </TouchableOpacity>

      <Text style={estilos.seccion}>Horarios</Text>
      <Text style={estilos.ayuda}>
        Podés cargar dos tramos por día, por ejemplo 08:00 a 12:00 y 16:30 a 20:30.
      </Text>
      {dias.map((d, i) => (
        <View key={i} style={estilos.diaBox}>
          <View style={estilos.diaCabecera}>
            <Text style={estilos.diaNombre}>{DIAS[i]}</Text>
            <Switch
              value={d.abierto}
              onValueChange={(v) => actualizarDia(i, { abierto: v })}
              trackColor={{ true: COLORES.primario }}
            />
          </View>

          {d.abierto && (
            <>
              <FilaTramo etiqueta="Tramo 1" tramo={d.t1} onChange={(t) => actualizarDia(i, { t1: t })} />
              {d.t2Activo ? (
                <>
                  <FilaTramo etiqueta="Tramo 2" tramo={d.t2} onChange={(t) => actualizarDia(i, { t2: t })} />
                  <TouchableOpacity onPress={() => actualizarDia(i, { t2Activo: false })}>
                    <Text style={estilos.quitar}>Quitar segundo tramo</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={() => actualizarDia(i, { t2Activo: true })}>
                  <Text style={estilos.agregarTramo}>+ Agregar segundo tramo</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      ))}

      <TouchableOpacity
        style={[estilos.botonGuardar, guardando && estilos.botonDeshabilitado]}
        onPress={guardar}
        disabled={guardando}
      >
        {guardando ? (
          <ActivityIndicator color={COLORES.blanco} />
        ) : (
          <Text style={estilos.botonGuardarTexto}>Guardar ficha</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={estilos.cancelar} onPress={() => router.back()}>
        <Text style={estilos.cancelarTexto}>Cancelar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function FilaTramo({
  etiqueta,
  tramo,
  onChange,
}: {
  etiqueta: string;
  tramo: Tramo;
  onChange: (t: Tramo) => void;
}) {
  return (
    <View style={estilos.filaTramo}>
      <Text style={estilos.tramoEtiqueta}>{etiqueta}</Text>
      <TextInput
        style={estilos.horaInput}
        value={tramo.abre}
        onChangeText={(v) => onChange({ ...tramo, abre: v })}
        placeholder="08:00"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={5}
        keyboardType="numbers-and-punctuation"
      />
      <Text style={estilos.a}>a</Text>
      <TextInput
        style={estilos.horaInput}
        value={tramo.cierra}
        onChangeText={(v) => onChange({ ...tramo, cierra: v })}
        placeholder="12:00"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={5}
        keyboardType="numbers-and-punctuation"
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORES.fondo },
  formulario: { padding: 20, gap: 6, paddingBottom: 48 },
  seccion: { fontSize: 18, fontWeight: '700', color: COLORES.texto, marginTop: 20 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 10 },
  ayuda: { fontSize: 12, color: COLORES.textoSecundario },
  input: {
    backgroundColor: COLORES.blanco, borderWidth: 1, borderColor: COLORES.borde,
    borderRadius: 10, padding: 12, fontSize: 15, color: COLORES.texto,
  },
  inputGrande: { minHeight: 100 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: COLORES.borde, backgroundColor: COLORES.blanco,
  },
  chipActivo: { backgroundColor: COLORES.primario, borderColor: COLORES.primario },
  chipTexto: { fontSize: 14, color: COLORES.texto },
  chipTextoActivo: { color: COLORES.blanco, fontWeight: '600' },
  fotos: { gap: 10, paddingVertical: 8 },
  fotoBox: { width: 110, height: 110, borderRadius: 10, overflow: 'hidden' },
  foto: { width: '100%', height: '100%' },
  quitarFoto: {
    position: 'absolute', top: 4, right: 4, backgroundColor: COLORES.negro + 'B0',
    borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center',
  },
  quitarFotoTexto: { color: COLORES.blanco, fontSize: 12, fontWeight: '700' },
  agregarFoto: {
    width: 110, height: 110, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed',
    borderColor: COLORES.primario, alignItems: 'center', justifyContent: 'center',
  },
  agregarFotoTexto: { color: COLORES.primario, fontWeight: '700' },
  filaVideo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  videoCargado: { color: COLORES.exito, fontWeight: '600' },
  videoPreview: {
    width: '100%', height: 180, borderRadius: 10,
    backgroundColor: COLORES.negro, marginTop: 6,
  },
  quitar: { color: COLORES.error, fontWeight: '600', paddingVertical: 6 },
  botonSecundario: {
    borderWidth: 1, borderColor: COLORES.primario, borderRadius: 10,
    padding: 12, alignItems: 'center', marginTop: 8,
  },
  botonSecundarioTexto: { color: COLORES.primario, fontWeight: '600' },
  diaBox: {
    backgroundColor: COLORES.blanco, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: COLORES.borde, gap: 8, marginTop: 6,
  },
  diaCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  diaNombre: { fontSize: 15, fontWeight: '600', color: COLORES.texto },
  filaTramo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tramoEtiqueta: { width: 60, fontSize: 13, color: COLORES.textoSecundario },
  horaInput: {
    flex: 1, borderWidth: 1, borderColor: COLORES.borde, borderRadius: 8,
    padding: 10, fontSize: 15, color: COLORES.texto, textAlign: 'center',
    backgroundColor: COLORES.fondo,
  },
  a: { color: COLORES.textoSecundario },
  agregarTramo: { color: COLORES.primario, fontWeight: '600', paddingVertical: 6 },
  botonDeshabilitado: { opacity: 0.6 },
  botonGuardar: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  botonGuardarTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  cancelar: { alignItems: 'center', padding: 14 },
  cancelarTexto: { color: COLORES.textoSecundario, fontSize: 15 },
});