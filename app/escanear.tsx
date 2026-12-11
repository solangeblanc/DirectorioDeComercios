import { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../src/hooks/useAuth';
import { validarUso } from '../src/servicios/promocionesServicio';
import { biometriaDisponible, verificarIdentidad } from '../src/servicios/biometria';
import { COLORES } from '../src/constantes/colores';

type Estado =
  | { tipo: 'escaneando' }
  | { tipo: 'validando' }
  | { tipo: 'ok'; codigo: string }
  | { tipo: 'error'; mensaje: string };

export default function EscanearScreen() {
  const { usuario } = useAuth();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [identidadOk, setIdentidadOk] = useState<boolean | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'escaneando' });
  // Evita validar dos veces el mismo QR, porque la cámara dispara el evento muchas veces por segundo.
  const procesando = useRef(false);

  const esComercio = usuario?.rol === 'comercio';

  useEffect(() => {
    if (esComercio) verificarAcceso();
  }, [esComercio]);

  async function verificarAcceso() {
    // Si el teléfono no tiene ningún bloqueo, no hay nada que pedir.
    if (!(await biometriaDisponible())) {
      setIdentidadOk(true);
      return;
    }
    setIdentidadOk(await verificarIdentidad());
  }

  async function alEscanear({ data }: { data: string }) {
    if (procesando.current) return;
    procesando.current = true;
    setEstado({ tipo: 'validando' });
    try {
      const uso = await validarUso(data.trim());
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEstado({ tipo: 'ok', codigo: uso.codigo });
    } catch (e: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setEstado({ tipo: 'error', mensaje: e.message });
    }
  }

  function escanearOtro() {
    procesando.current = false;
    setEstado({ tipo: 'escaneando' });
  }

  if (!usuario || !esComercio) {
    return (
      <Mensaje
        texto="Esta pantalla es sólo para cuentas de comercio."
        boton="Volver"
        onPress={() => router.back()}
      />
    );
  }

  if (identidadOk === null || (!permiso && identidadOk)) {
    return <Cargando />;
  }

  if (!identidadOk) {
    return (
      <Mensaje
        texto="Confirmá que sos vos para escanear."
        boton="Verificar de nuevo"
        onPress={verificarAcceso}
      />
    );
  }

  if (permiso && !permiso.granted) {
    return (
      <Mensaje
        texto="Necesitamos permiso para usar la cámara."
        boton="Dar permiso"
        onPress={pedirPermiso}
      />
    );
  }

  if (estado.tipo === 'validando') return <Cargando />;

  if (estado.tipo === 'ok') {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.exito}>✓ Código validado</Text>
        <Text style={estilos.codigo}>{estado.codigo}</Text>
        <Text style={estilos.texto}>Ya podés entregar la promoción.</Text>
        <Boton texto="Escanear otro" onPress={escanearOtro} />
        <Boton texto="Volver" secundario onPress={() => router.back()} />
      </View>
    );
  }

  if (estado.tipo === 'error') {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.error}>{estado.mensaje}</Text>
        <Boton texto="Escanear otro" onPress={escanearOtro} />
        <Boton texto="Volver" secundario onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={estilos.contenedorCamara}>
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={alEscanear}
      />
      <View style={estilos.instruccionBox}>
        <Text style={estilos.instruccion}>Apuntá la cámara al QR del cliente</Text>
      </View>
    </View>
  );
}

function Cargando() {
  return (
    <View style={estilos.centrado}>
      <ActivityIndicator size="large" color={COLORES.primario} />
    </View>
  );
}

function Mensaje({ texto, boton, onPress }: { texto: string; boton: string; onPress: () => void }) {
  return (
    <View style={estilos.centrado}>
      <Text style={estilos.texto}>{texto}</Text>
      <Boton texto={boton} onPress={onPress} />
    </View>
  );
}

function Boton({ texto, onPress, secundario }: { texto: string; onPress: () => void; secundario?: boolean }) {
  return (
    <TouchableOpacity
      style={[estilos.boton, secundario && estilos.botonSecundario]}
      onPress={onPress}
    >
      <Text style={[estilos.botonTexto, secundario && estilos.botonSecundarioTexto]}>{texto}</Text>
    </TouchableOpacity>
  );
}

const estilos = StyleSheet.create({
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: COLORES.fondo },
  texto: { fontSize: 15, color: COLORES.texto, textAlign: 'center' },
  exito: { fontSize: 20, fontWeight: 'bold', color: COLORES.exito },
  codigo: { fontSize: 24, fontWeight: 'bold', color: COLORES.primario, letterSpacing: 3 },
  error: { fontSize: 16, color: COLORES.error, textAlign: 'center', fontWeight: '600' },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 14, minWidth: 220, alignItems: 'center' },
  botonTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 15 },
  botonSecundario: { backgroundColor: 'transparent' },
  botonSecundarioTexto: { color: COLORES.primario },
  contenedorCamara: { flex: 1, backgroundColor: COLORES.negro },
  instruccionBox: { position: 'absolute', bottom: 48, left: 24, right: 24, backgroundColor: COLORES.negro + 'B0', borderRadius: 10, padding: 14 },
  instruccion: { color: COLORES.blanco, fontSize: 15, textAlign: 'center', fontWeight: '600' },
});