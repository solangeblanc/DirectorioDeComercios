import * as SQLite from 'expo-sqlite';

const NOMBRE = 'directorio.db';
let instancia: SQLite.SQLiteDatabase | null = null;

/** Abre la base una sola vez y crea las tablas si todavía no existen. */
export async function obtenerBaseDeDatos(): Promise<SQLite.SQLiteDatabase> {
  if (instancia) return instancia;

  const db = await SQLite.openDatabaseAsync(NOMBRE);
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS comercios (
      id TEXT PRIMARY KEY NOT NULL,
      datos TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meta (
      clave TEXT PRIMARY KEY NOT NULL,
      valor TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cache (
      clave TEXT PRIMARY KEY NOT NULL,
      valor TEXT NOT NULL,
      actualizado TEXT NOT NULL
    );
  `);

  instancia = db;
  return db;
}