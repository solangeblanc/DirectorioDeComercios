import { crearResena } from './resenasServicio';
import { leerPendientes, quitarPendiente } from '../persistencia/colaResenas';

export interface ResultadoSync {
  subidas: number;
  rechazadas: string[];
}

/**
 * Sube las reseñas guardadas sin conexión.
 * - Sin conexión: la reseña queda en la cola para el próximo intento.
 * - La API la rechaza: se saca de la cola y se informa el motivo.
 */
export async function sincronizarResenas(): Promise<ResultadoSync> {
  const pendientes = await leerPendientes();
  const resultado: ResultadoSync = { subidas: 0, rechazadas: [] };

  for (const p of pendientes) {
    try {
      await crearResena(p.comercioId, {
        id: p.id,
        estrellas: p.estrellas,
        comentario: p.comentario,
        creadaEn: p.creadaEn,
      });
      await quitarPendiente(p.id);
      resultado.subidas++;
    } catch (e: any) {
      if (!e.sinRespuesta) {
        await quitarPendiente(p.id);
        const extracto = p.comentario.length > 40 ? `${p.comentario.slice(0, 40)}…` : p.comentario;
        resultado.rechazadas.push(`"${extracto}": ${e.message}`);
      }
    }
  }
  return resultado;
}