import { Horario } from '../tipos';

export function estaAbierto(horarios: Horario[]): boolean {
  if (!horarios || horarios.length === 0) return false;

  const ahora = new Date();
  const diaActual = ahora.getDay(); // 0 domingo
  const horaActual = ahora.getHours() * 60 + ahora.getMinutes();

  return horarios.some((h) => {
    if (h.dia !== diaActual) return false;
    const [abreH, abreM] = h.abre.split(':').map(Number);
    const [cierraH, cierraM] = h.cierra.split(':').map(Number);
    const abre = abreH * 60 + abreM;
    const cierra = cierraH * 60 + cierraM;
    return horaActual >= abre && horaActual < cierra;
  });
}

export function proximoCierre(horarios: Horario[]): string | null {
  if (!horarios || horarios.length === 0) return null;

  const ahora = new Date();
  const diaActual = ahora.getDay();
  const horaActual = ahora.getHours() * 60 + ahora.getMinutes();

  const tramosHoy = horarios.filter((h) => {
    if (h.dia !== diaActual) return false;
    const [abreH, abreM] = h.abre.split(':').map(Number);
    const [cierraH, cierraM] = h.cierra.split(':').map(Number);
    const abre = abreH * 60 + abreM;
    const cierra = cierraH * 60 + cierraM;
    return horaActual >= abre && horaActual < cierra;
  });

  if (tramosHoy.length === 0) return null;
  return tramosHoy[0].cierra;
}

export function textoEstado(horarios: Horario[]): string {
  if (!horarios || horarios.length === 0) return 'Cerrado por vacaciones';
  if (estaAbierto(horarios)) {
    const cierre = proximoCierre(horarios);
    return cierre ? `Abierto · cierra ${cierre}` : 'Abierto';
  }
  return 'Cerrado';
}