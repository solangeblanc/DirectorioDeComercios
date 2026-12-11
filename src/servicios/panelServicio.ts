import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import apiClient from './apiClient';
import { API_BASE_URL } from '../constantes/api';
import { Comercio, Promocion, RespuestaLista, RespuestaUno } from '../tipos';

export interface DatosPromocion {
  titulo: string;
  detalle: string;
  descuento: number | null;
  hasta: string; // ISO 8601 con zona
  soloApp: boolean;
}

export interface ArchivoSubido {
  url: string;
  tipo: 'imagen' | 'audio' | 'video';
  bytes: number;
}

/** Lo que el comercio puede cambiar de su ficha. Lo que no se manda queda como estaba. */
export interface CambiosComercio {
  nombre?: string;
  descripcion?: string;
  direccion?: string;
  coordenadas?: { latitud: number; longitud: number };
  telefono?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  imagenes?: string[];
  videoUrl?: string | null;
  horarios?: Comercio['horarios'];
  mediosDePago?: string[];
}

// ---- Ficha ----

export async function obtenerMiComercio(): Promise<Comercio> {
  const { data } = await apiClient.get<RespuestaUno<Comercio>>('/mi-comercio');
  return data.datos;
}

export async function actualizarMiComercio(cambios: CambiosComercio): Promise<Comercio> {
  const { data } = await apiClient.patch<RespuestaUno<Comercio>>('/mi-comercio', cambios);
  return data.datos;
}

/**
 * Sube una foto o un video a /archivos con la subida nativa de Expo.
 * Si falla, el mensaje dice el código HTTP y lo que respondió la API.
 */
export async function subirArchivo(uri: string, nombre: string, mime: string): Promise<ArchivoSubido> {
  const token = await SecureStore.getItemAsync('token');

  const respuesta = await FileSystem.uploadAsync(`${API_BASE_URL}/archivos`, uri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: 'archivo',
    mimeType: mime,
    headers: { Authorization: `Bearer ${token}` },
  });

  let json: any = null;
  try {
    json = JSON.parse(respuesta.body);
  } catch {
    json = null;
  }

  if (respuesta.status < 200 || respuesta.status >= 300) {
    const motivo = json?.error?.mensaje ?? 'la API no devolvió un motivo';
    throw new Error(`Código ${respuesta.status}: ${motivo} (${nombre}, ${mime})`);
  }
  return (json as RespuestaUno<ArchivoSubido>).datos;
}

// ---- Promociones ----

/** Todas mis promociones: vigentes, vencidas y dadas de baja, con su cantidad de usos. */
export async function obtenerMisPromociones(): Promise<Promocion[]> {
  const { data } = await apiClient.get<RespuestaLista<Promocion>>('/mi-comercio/promociones');
  return data.datos;
}

export async function crearPromocion(datos: DatosPromocion): Promise<Promocion> {
  const { data } = await apiClient.post<RespuestaUno<Promocion>>('/mi-comercio/promociones', datos);
  return data.datos;
}

/** Sólo se puede editar una promoción que no esté vencida. */
export async function editarPromocion(
  id: string,
  cambios: Partial<DatosPromocion>
): Promise<Promocion> {
  const { data } = await apiClient.patch<RespuestaUno<Promocion>>(
    `/mi-comercio/promociones/${id}`,
    cambios
  );
  return data.datos;
}

/** Da de baja la promoción: queda inactiva, no se borra. La API responde 204. */
export async function darDeBajaPromocion(id: string): Promise<void> {
  await apiClient.delete(`/mi-comercio/promociones/${id}`);
}