import { guardarCache, leerCache } from './cache';

export interface ResenaPendiente {
  id: string;
  comercioId: string;
  estrellas: 1 | 2 | 3 | 4 | 5;
  comentario: string;
  creadaEn: string;
}

const CLAVE = 'resenas_pendientes';

/** Id con el formato que pide la API: "res-" más letras y números. */
function nuevoId(): string {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `res-${Date.now().toString(36)}${aleatorio}`;
}

export async function leerPendientes(): Promise<ResenaPendiente[]> {
  const guardadas = await leerCache<ResenaPendiente[]>(CLAVE).catch(() => null);
  return guardadas?.valor ?? [];
}

export async function encolarResena(
  datos: Pick<ResenaPendiente, 'comercioId' | 'estrellas' | 'comentario'>
): Promise<ResenaPendiente> {
  const nueva: ResenaPendiente = {
    ...datos,
    id: nuevoId(),
    creadaEn: new Date().toISOString(),
  };
  const actuales = await leerPendientes();
  await guardarCache(CLAVE, [...actuales, nueva]);
  return nueva;
}

export async function quitarPendiente(id: string): Promise<void> {
  const actuales = await leerPendientes();
  await guardarCache(CLAVE, actuales.filter((p) => p.id !== id));
}