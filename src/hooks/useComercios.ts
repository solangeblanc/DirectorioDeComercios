import { useCallback, useEffect, useRef, useState } from 'react';
import { Comercio, Rubro } from '../tipos';
import { obtenerComercios, obtenerRubros } from '../servicios/comerciosServicio';
import {
  guardarComercios,
  guardarRubros,
  leerComercios,
  leerRubros,
  ultimaActualizacionComercios,
} from '../persistencia/cacheComercios';
import { useHayRed } from './useRed';

export interface EstadoComercios {
  comercios: Comercio[];
  rubros: Rubro[];
  cargando: boolean;
  refrescando: boolean;
  error: string | null;
  sinConexion: boolean;
  ultimaSync: string | null;
  recargar: (desdeRefresh?: boolean) => Promise<void>;
}

/**
 * Muestra primero lo guardado en el teléfono y después pide la API.
 * Si no hay red, o la API falla y hay datos guardados, se muestran con el aviso.
 * Cuando vuelve la red, se actualizan los datos solos.
 */
export function useComercios(): EstadoComercios {
  const [comercios, setComercios] = useState<Comercio[]>([]);
  const [rubros, setRubros] = useState<Rubro[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [falloApi, setFalloApi] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<string | null>(null);

  const hayRed = useHayRed();
  const primeraVez = useRef(true);

  const recargar = useCallback(async (desdeRefresh = false) => {
    if (desdeRefresh) setRefrescando(true);
    try {
      // La API permite hasta 1000 comercios por página, así que se piden todos de una vez.
      const [respuesta, rubrosApi] = await Promise.all([
        obtenerComercios({ porPagina: 1000 }),
        obtenerRubros(),
      ]);
      const lista = respuesta.datos;
      await guardarComercios(lista);
      await guardarRubros(rubrosApi);
      setComercios(lista);
      setRubros(rubrosApi);
      setUltimaSync(new Date().toISOString());
      setFalloApi(false);
      setError(null);
    } catch (e: any) {
      const guardados = await leerComercios().catch(() => []);
      if (guardados.length > 0) {
        setComercios(guardados);
        setRubros(await leerRubros().catch(() => []));
        setUltimaSync(await ultimaActualizacionComercios().catch(() => null));
        setFalloApi(true);
      } else {
        setError(e.message || 'No se pudieron cargar los comercios.');
      }
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  // Carga inicial: primero lo guardado, después la API.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      const [guardados, rubrosGuardados, ultima] = await Promise.all([
        leerComercios().catch(() => []),
        leerRubros().catch(() => []),
        ultimaActualizacionComercios().catch(() => null),
      ]);
      if (cancelado) return;
      if (guardados.length > 0) {
        setComercios(guardados);
        setRubros(rubrosGuardados);
        setUltimaSync(ultima);
        setCargando(false);
      }
      await recargar();
    })();
    return () => {
      cancelado = true;
    };
  }, [recargar]);

  // Cuando vuelve la red, se actualiza. La primera vez no hace falta: ya carga el efecto de arriba.
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    if (hayRed) recargar();
  }, [hayRed, recargar]);

  return {
    comercios,
    rubros,
    cargando,
    refrescando,
    error,
    sinConexion: falloApi || !hayRed,
    ultimaSync,
    recargar,
  };
}