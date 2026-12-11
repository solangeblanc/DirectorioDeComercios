import { useEffect, useRef } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORES } from '../src/constantes/colores';
import { AuthProvider, useAuth } from '../src/contextos/AuthContext';
import { biometriaActiva } from '../src/servicios/biometria';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <ArranqueConSesion />
      <Stack
        initialRouteName="(tabs)"
        screenOptions={{
          headerStyle: { backgroundColor: COLORES.primario },
          headerTintColor: COLORES.blanco,
          headerTitleStyle: { fontWeight: 'bold' },
          contentStyle: { backgroundColor: COLORES.fondo },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="bloqueo"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="comercio/[id]"
          options={{ title: 'Comercio', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="promocion/[id]"
          options={{ title: 'Promoción', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="favoritos"
          options={{ title: 'Mis favoritos', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="mis-codigos"
          options={{ title: 'Mis promociones', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="rubros-interes"
          options={{ title: 'Rubros de interés', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="escanear"
          options={{ title: 'Escanear código', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="resena/[id]"
          options={{ title: 'Tu reseña', headerBackTitle: 'Cancelar' }}
        />
        <Stack.Screen
          name="panel-comercio"
          options={{ title: 'Mi comercio', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="panel-ficha"
          options={{ title: 'Ficha del comercio', headerBackTitle: 'Cancelar' }}
        />
        <Stack.Screen
          name="panel-vacaciones"
          options={{ title: 'Cierre por vacaciones', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="panel-promociones"
          options={{ title: 'Promociones del comercio', headerBackTitle: 'Volver' }}
        />
        <Stack.Screen
          name="panel-promocion"
          options={{ title: 'Promoción', headerBackTitle: 'Cancelar' }}
        />
        <Stack.Screen
          name="panel-resenas"
          options={{ title: 'Reseñas', headerBackTitle: 'Volver' }}
        />
      </Stack>
    </AuthProvider>
  );
}

/** Al abrir la app: si hay sesión y huella activa, pide verificarla. */
function ArranqueConSesion() {
  const { usuario, cargando } = useAuth();
  const router = useRouter();
  const resuelto = useRef(false);

  useEffect(() => {
    if (cargando || resuelto.current) return;
    resuelto.current = true;
    if (!usuario) return;
    biometriaActiva().then((activa) => {
      if (activa) router.push('/bloqueo');
    });
  }, [cargando, usuario]);

  return null;
}