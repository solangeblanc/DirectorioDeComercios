import { Directory, File, Paths } from 'expo-file-system';

const carpeta = new Directory(Paths.document, 'medios');

/** Nombre de archivo estable a partir de la URL, para no bajarlo dos veces. */
function nombreDesde(url: string): string {
  const sinParametros = url.split('?')[0];
  const ultimo = sinParametros.split('/').pop() || 'archivo';
  const extension = ultimo.includes('.') ? ultimo.slice(ultimo.lastIndexOf('.')) : '';
  const base = url.replace(/[^a-zA-Z0-9]/g, '_').slice(-100);
  return `${base}${extension}`;
}

/**
 * Devuelve la ruta del archivo en el teléfono. Si todavía no está, lo descarga.
 * Si no hay conexión y nunca se guardó, devuelve la URL original.
 */
export async function archivoLocal(url: string): Promise<string> {
  try {
    if (!carpeta.exists) {
      carpeta.create({ intermediates: true, idempotent: true });
    }
    const destino = new File(carpeta, nombreDesde(url));
    if (destino.exists) return destino.uri;

    const descargado = await File.downloadFileAsync(url, destino);
    return descargado.uri;
  } catch {
    return url;
  }
}