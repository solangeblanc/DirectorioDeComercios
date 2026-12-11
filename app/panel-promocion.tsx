import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, Switch,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  crearPromocion, editarPromocion, obtenerMisPromociones, DatosPromocion,
} from '../src/servicios/panelServicio';
import { COLORES } from '../src/constantes/colores';

const MAX_TITULO = 120;
const MAX_DETALLE = 2000;

/** "AAAA-MM-DD" -> fin de ese día, en horario de Argentina. */
function aIsoFinDelDia(fecha: string): string {
  return `${fecha}T23:59:59-03:00`;
}

export default function PanelPromocionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editando = !!id;

  const [cargando, setCargando] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [detalle, setDetalle] = useState('');
  const [descuento, setDescuento] = useState('');
  const [hasta, setHasta] = useState('');
  const [soloApp, setSoloApp] = useState(false);

  // Si estamos editando, se cargan los datos actuales de la promoción.
  useEffect(() => {
    if (!id) return;
    obtenerMisPromociones()
      .then((lista) => {
        const p = lista.find((x) => x.id === id);
        if (!p) {
          Alert.alert('No encontrada', 'No encontramos esa promoción.');
          router.back();
          return;
        }
        setTitulo(p.titulo);
        setDetalle(p.detalle);
        setDescuento(p.descuento !== null ? String(p.descuento) : '');
        setHasta(p.hasta.slice(0, 10));
        setSoloApp(p.soloApp);
      })
      .catch((e) => {
        Alert.alert('Error', e.message);
        router.back();
      })
      .finally(() => setCargando(false));
  }, [id]);

  /** Mismas reglas que la API, para avisar antes de enviar. */
  function validar(): string | null {
    if (!titulo.trim()) return 'Falta el título de la promoción.';
    if (titulo.trim().length > MAX_TITULO) return `El título puede tener hasta ${MAX_TITULO} letras.`;
    if (!detalle.trim()) return 'Falta el detalle: contá las condiciones.';
    if (detalle.trim().length > MAX_DETALLE) return `El detalle puede tener hasta ${MAX_DETALLE} letras.`;

    if (descuento.trim() !== '') {
      const n = Number(descuento);
      if (!Number.isInteger(n) || n < 1 || n > 100) {
        return 'El descuento tiene que ser un número entero de 1 a 100. Dejalo vacío si no es un descuento.';
      }
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta)) {
      return 'La fecha de fin tiene que tener el formato AAAA-MM-DD, por ejemplo 2026-12-31.';
    }
    const fin = new Date(aIsoFinDelDia(hasta));
    if (isNaN(fin.getTime()) || fin.getTime() <= Date.now()) {
      return 'La fecha de fin tiene que ser una fecha válida posterior a hoy.';
    }
    return null;
  }

  async function guardar() {
    const problema = validar();
    if (problema) {
      Alert.alert('Revisá los datos', problema);
      return;
    }

    const datos: DatosPromocion = {
      titulo: titulo.trim(),
      detalle: detalle.trim(),
      descuento: descuento.trim() === '' ? null : Number(descuento),
      hasta: aIsoFinDelDia(hasta),
      soloApp,
    };

    setGuardando(true);
    try {
      if (id) await editarPromocion(id, datos);
      else await crearPromocion(datos);
      router.back();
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
      <Text style={estilos.etiqueta}>Título</Text>
      <TextInput
        style={estilos.input}
        value={titulo}
        onChangeText={setTitulo}
        placeholder="Ej: 15% en pinturas"
        placeholderTextColor={COLORES.textoSecundario}
        maxLength={MAX_TITULO}
      />

      <Text style={estilos.etiqueta}>Condiciones</Text>
      <TextInput
        style={[estilos.input, estilos.inputGrande]}
        value={detalle}
        onChangeText={setDetalle}
        placeholder="Ej: Válido en pinturas de todas las marcas. No acumulable."
        placeholderTextColor={COLORES.textoSecundario}
        multiline
        textAlignVertical="top"
        maxLength={MAX_DETALLE}
      />

      <Text style={estilos.etiqueta}>Descuento (%)</Text>
      <TextInput
        style={estilos.input}
        value={descuento}
        onChangeText={setDescuento}
        placeholder="Ej: 15. Dejalo vacío si no es un descuento."
        placeholderTextColor={COLORES.textoSecundario}
        keyboardType="number-pad"
        maxLength={3}
      />

      <Text style={estilos.etiqueta}>Válida hasta</Text>
      <TextInput
        style={estilos.input}
        value={hasta}
        onChangeText={setHasta}
        placeholder="AAAA-MM-DD, por ejemplo 2026-12-31"
        placeholderTextColor={COLORES.textoSecundario}
        autoCapitalize="none"
        maxLength={10}
      />

      <View style={estilos.fila}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={estilos.etiqueta}>Sólo con la app</Text>
          <Text style={estilos.ayuda}>
            El vecino genera un código desde la app y vos lo validás en el mostrador.
          </Text>
        </View>
        <Switch value={soloApp} onValueChange={setSoloApp} trackColor={{ true: COLORES.primario }} />
      </View>

      <TouchableOpacity
        style={[estilos.botonGuardar, guardando && estilos.botonDeshabilitado]}
        onPress={guardar}
        disabled={guardando}
      >
        {guardando ? (
          <ActivityIndicator color={COLORES.blanco} />
        ) : (
          <Text style={estilos.botonGuardarTexto}>{id ? 'Guardar cambios' : 'Crear promoción'}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={estilos.cancelar} onPress={() => router.back()}>
        <Text style={estilos.cancelarTexto}>Cancelar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORES.fondo },
  formulario: { padding: 20, gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: COLORES.texto, marginTop: 12 },
  ayuda: { fontSize: 12, color: COLORES.textoSecundario, marginTop: 2 },
  input: {
    backgroundColor: COLORES.blanco, borderWidth: 1, borderColor: COLORES.borde,
    borderRadius: 10, padding: 14, fontSize: 16, color: COLORES.texto,
  },
  inputGrande: { minHeight: 110 },
  fila: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  botonGuardar: {
    backgroundColor: COLORES.primario, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  botonDeshabilitado: { opacity: 0.6 },
  botonGuardarTexto: { color: COLORES.blanco, fontSize: 16, fontWeight: 'bold' },
  cancelar: { alignItems: 'center', padding: 14 },
  cancelarTexto: { color: COLORES.textoSecundario, fontSize: 15 },
});