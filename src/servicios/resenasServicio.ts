import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Resena, RespuestaLista, RespuestaUno } from '../tipos';

export interface NuevaResena {
  id?: string;            // lo genera el teléfono si la reseña se guardó sin conexión
  estrellas: 1 | 2 | 3 | 4 | 5;
  comentario: string;
  creadaEn?: string;      // cuándo se escribió, ISO con zona
}

export interface CambiosResena {
  estrellas?: 1 | 2 | 3 | 4 | 5;
  comentario?: string;
}

/** Reseñas de un comercio, de la más nueva a la más vieja. Es pública. */
export async function obtenerResenas(
  comercioId: string,
  pagina = 1,
  porPagina = 20
): Promise<RespuestaLista<Resena>> {
  const { data } = await apiClient.get<RespuestaLista<Resena>>(
    `${ENDPOINTS.comercios}/${comercioId}/resenas`,
    { params: { pagina, porPagina } }
  );
  return data;
}

/**
 * Deja una reseña. Si se manda el mismo `id` dos veces, la API no la duplica.
 */
export async function crearResena(comercioId: string, cuerpo: NuevaResena): Promise<Resena> {
  const { data } = await apiClient.post<RespuestaUno<Resena>>(
    `${ENDPOINTS.comercios}/${comercioId}/resenas`,
    cuerpo
  );
  return data.datos;
}

/** Edita una reseña propia. Lo que no se manda queda como estaba. */
export async function editarResena(id: string, cambios: CambiosResena): Promise<Resena> {
  const { data } = await apiClient.patch<RespuestaUno<Resena>>(`/resenas/${id}`, cambios);
  return data.datos;
}

/** Borra una reseña propia. La API responde 204, sin cuerpo. */
export async function borrarResena(id: string): Promise<void> {
  await apiClient.delete(`/resenas/${id}`);
}

/** Marca una reseña ajena como ofensiva. Repetirlo no cambia nada. */
export async function reportarResena(id: string): Promise<Resena> {
  const { data } = await apiClient.post<RespuestaUno<Resena>>(`/resenas/${id}/reportes`);
  return data.datos;
}

/** El comercio responde a una reseña. Sólo una vez, y sólo el dueño. */
export async function responderResena(id: string, respuesta: string): Promise<Resena> {
  const { data } = await apiClient.post<RespuestaUno<Resena>>(
    `/resenas/${id}/respuesta`,
    { respuesta }
  );
  return data.datos;
}