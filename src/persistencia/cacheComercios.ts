import { obtenerBaseDeDatos } from './baseDeDatos';
import { Comercio, Rubro } from '../tipos';

const CLAVE_ACTUALIZADO = 'comercios_actualizado';
const CLAVE_RUBROS = 'rubros';

/** Reemplaza el listado guardado por el que llegó de la API. */
export async function guardarComercios(comercios: Comercio[]): Promise<void> {
  const db = await obtenerBaseDeDatos();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM comercios');
    for (const comercio of comercios) {
      await db.runAsync(
        'INSERT INTO comercios (id, datos) VALUES (?, ?)',
        comercio.id,
        JSON.stringify(comercio)
      );
    }
    await db.runAsync(
      'INSERT OR REPLACE INTO meta (clave, valor) VALUES (?, ?)',
      CLAVE_ACTUALIZADO,
      new Date().toISOString()
    );
  });
}

/** Devuelve el listado guardado. Lista vacía si nunca se guardó nada. */
export async function leerComercios(): Promise<Comercio[]> {
  const db = await obtenerBaseDeDatos();
  const filas = await db.getAllAsync<{ datos: string }>(
    'SELECT datos FROM comercios ORDER BY id'
  );
  return filas.map((fila) => JSON.parse(fila.datos) as Comercio);
}

/** Cuándo se guardó el listado por última vez. null si nunca. */
export async function ultimaActualizacionComercios(): Promise<string | null> {
  const db = await obtenerBaseDeDatos();
  const fila = await db.getFirstAsync<{ valor: string }>(
    'SELECT valor FROM meta WHERE clave = ?',
    CLAVE_ACTUALIZADO
  );
  return fila?.valor ?? null;
}

/** Guarda los rubros para que los filtros funcionen sin conexión. */
export async function guardarRubros(rubros: Rubro[]): Promise<void> {
  const db = await obtenerBaseDeDatos();
  await db.runAsync(
    'INSERT OR REPLACE INTO meta (clave, valor) VALUES (?, ?)',
    CLAVE_RUBROS,
    JSON.stringify(rubros)
  );
}

/** Lista de rubros guardada. Vacía si nunca se guardó. */
export async function leerRubros(): Promise<Rubro[]> {
  const db = await obtenerBaseDeDatos();
  const fila = await db.getFirstAsync<{ valor: string }>(
    'SELECT valor FROM meta WHERE clave = ?',
    CLAVE_RUBROS
  );
  return fila ? (JSON.parse(fila.valor) as Rubro[]) : [];
}