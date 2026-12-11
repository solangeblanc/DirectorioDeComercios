import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Usuario, RespuestaUno } from '../tipos';

export interface CambiosYo {
  nombre?: string;
  rubrosDeInteres?: string[];
  avisosActivos?: boolean;
}

/** Cambia mis datos. Lo que no se manda queda como estaba. Devuelve el usuario actualizado. */
export async function actualizarYo(cambios: CambiosYo): Promise<Usuario> {
  const { data } = await apiClient.patch<RespuestaUno<Usuario>>(ENDPOINTS.yo, cambios);
  return data.datos;
}