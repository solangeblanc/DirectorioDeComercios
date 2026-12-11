import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../constantes/api';

let alVencer: (() => void) | null = null;

/** El AuthProvider registra qué hacer cuando el token deja de servir. */
export function alVencerSesion(fn: () => void) {
  alVencer = fn;
}

export interface ErrorDeApi extends Error {
  status?: number;        // código HTTP, si la API respondió
  sinRespuesta: boolean;  // true si no hubo respuesta: sin conexión o timeout
}

function crearError(mensaje: string, status?: number): ErrorDeApi {
  const err = new Error(mensaje) as ErrorDeApi;
  err.status = status;
  err.sinRespuesta = status === undefined;
  return err;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Un 401 fuera de /auth/ significa que el token venció.
    // Un 401 dentro de /auth/ es sólo una contraseña incorrecta.
    const esAuth = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !esAuth && alVencer) {
      alVencer();
    }

    if (error.response) {
      const mensaje = error.response.data?.error?.mensaje ?? 'La API respondió con un error.';
      return Promise.reject(crearError(mensaje, error.response.status));
    }
    return Promise.reject(crearError('Sin conexión con el servidor.'));
  }
);

export default apiClient;