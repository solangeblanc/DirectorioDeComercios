import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Comercio, Rubro, RespuestaLista, RespuestaUno } from '../tipos';

export interface FiltrosComercios {
  q?: string;
  rubroId?: string;
  latitud?: number;
  longitud?: number;
  radioMetros?: number;
  orden?: 'nombre' | 'distancia' | 'puntaje';
  pagina?: number;
  porPagina?: number;
}

export async function obtenerComercios(
  filtros: FiltrosComercios = {}
): Promise<RespuestaLista<Comercio>> {
  const { data } = await apiClient.get<RespuestaLista<Comercio>>(
    ENDPOINTS.comercios,
    { params: filtros }
  );
  return data;
}

export async function obtenerComercio(id: string): Promise<Comercio> {
  const { data } = await apiClient.get<RespuestaUno<Comercio>>(
    `${ENDPOINTS.comercios}/${id}`
  );
  return data.datos;
}

export async function obtenerRubros(): Promise<Rubro[]> {
  const { data } = await apiClient.get<RespuestaLista<Rubro>>(ENDPOINTS.rubros);
  return data.datos;
}