import { obtenerBaseDeDatos } from './baseDeDatos';

export interface EntradaCache<T> {
  valor: T;
  actualizado: string;
}

/** Guarda cualquier dato JSON bajo una clave, con la fecha de guardado. */
export async function guardarCache(clave: string, valor: unknown): Promise<void> {
  const db = await obtenerBaseDeDatos();
  await db.runAsync(
    'INSERT OR REPLACE INTO cache (clave, valor, actualizado) VALUES (?, ?, ?)',
    clave,
    JSON.stringify(valor),
    new Date().toISOString()
  );
}

/** Lee lo guardado bajo una clave. null si nunca se guardó. */
export async function leerCache<T>(clave: string): Promise<EntradaCache<T> | null> {
  const db = await obtenerBaseDeDatos();
  const fila = await db.getFirstAsync<{ valor: string; actualizado: string }>(
    'SELECT valor, actualizado FROM cache WHERE clave = ?',
    clave
  );
  if (!fila) return null;
  return { valor: JSON.parse(fila.valor) as T, actualizado: fila.actualizado };
}