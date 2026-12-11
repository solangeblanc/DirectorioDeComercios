import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Comercio, Usuario, RespuestaUno } from '../tipos';
import { obtenerComercio } from './comerciosServicio';

/** Agrega el comercio a favoritos. Devuelve el usuario actualizado. */
export async function agregarFavorito(comercioId: string): Promise<Usuario> {
  const { data } = await apiClient.put<RespuestaUno<Usuario>>(
    `${ENDPOINTS.yo}/favoritos/${comercioId}`
  );
  return data.datos;
}

/** Quita el comercio de favoritos. La API responde 204, sin cuerpo. */
export async function quitarFavorito(comercioId: string): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.yo}/favoritos/${comercioId}`);
}

/** Trae los comercios favoritos, en el orden en que se agregaron. */
export async function obtenerFavoritos(ids: string[]): Promise<Comercio[]> {
  return Promise.all(ids.map((id) => obtenerComercio(id)));
}