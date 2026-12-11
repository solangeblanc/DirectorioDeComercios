import { useNetworkState } from 'expo-network';

/** true si hay conexión a internet. Mientras no se sabe, asume que sí. */
export function useHayRed(): boolean {
  const estado = useNetworkState();
  return estado.isInternetReachable ?? estado.isConnected ?? true;
}