import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Promocion, UsoDePromocion, RespuestaLista, RespuestaUno } from '../tipos';

export type EstadoPromo = 'vigentes' | 'proximas' | 'por-vencer';

export async function obtenerPromociones(
  estado: EstadoPromo = 'vigentes',
  rubroId?: string,
  comercioId?: string
): Promise<Promocion[]> {
  const { data } = await apiClient.get<RespuestaLista<Promocion>>(
    ENDPOINTS.promociones,
    { params: { estado, rubroId, comercioId } }
  );
  return data.datos;
}

export async function obtenerPromocion(id: string): Promise<Promocion> {
  const { data } = await apiClient.get<RespuestaUno<Promocion>>(
    `${ENDPOINTS.promociones}/${id}`
  );
  return data.datos;
}

/** Genera mi código para una promoción. Si ya lo tenía, devuelve el mismo. */
export async function usarPromocion(id: string): Promise<UsoDePromocion> {
  const { data } = await apiClient.post<RespuestaUno<UsoDePromocion>>(
    `${ENDPOINTS.promociones}/${id}/usos`
  );
  return data.datos;
}

/** Mis códigos, validados o no, los más nuevos primero. */
export async function obtenerMisUsos(): Promise<UsoDePromocion[]> {
  const { data } = await apiClient.get<RespuestaLista<UsoDePromocion>>(
    ENDPOINTS.usos
  );
  return data.datos;
}

/** Comercio: valida el código que muestra el cliente. Registra el uso. */
export async function validarUso(codigo: string): Promise<UsoDePromocion> {
  const { data } = await apiClient.post<RespuestaUno<UsoDePromocion>>(
    '/mi-comercio/usos/validar',
    { codigo }
  );
  return data.datos;
}