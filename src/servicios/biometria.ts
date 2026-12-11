import * as LocalAuthentication from 'expo-local-authentication';
import Storage from 'expo-sqlite/kv-store';

// Preferencia del usuario: se guarda en kv-store, no en SecureStore.
// SecureStore queda sólo para el token de sesión.
const CLAVE = 'biometria_activa';

/**
 * true si el teléfono tiene algún bloqueo: huella, rostro, patrón, PIN o contraseña.
 * Si no tiene ninguno, la app usa sólo el ingreso con contraseña.
 */
export async function biometriaDisponible(): Promise<boolean> {
  const nivel = await LocalAuthentication.getEnrolledLevelAsync();
  return nivel !== LocalAuthentication.SecurityLevel.NONE;
}

export async function biometriaActiva(): Promise<boolean> {
  return (await Storage.getItem(CLAVE)) === 'si';
}

export async function setBiometriaActiva(valor: boolean): Promise<void> {
  if (valor) await Storage.setItem(CLAVE, 'si');
  else await Storage.removeItem(CLAVE);
}

/**
 * Pide la verificación del teléfono. Si hay huella o rostro, los usa.
 * Si no, muestra el patrón, PIN o contraseña del teléfono.
 */
export async function verificarIdentidad(): Promise<boolean> {
  const resultado = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirmá que sos vos',
    cancelLabel: 'Usar contraseña',
    fallbackLabel: 'Usar contraseña',
    disableDeviceFallback: false,
  });
  return resultado.success;
}