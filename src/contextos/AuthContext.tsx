import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Usuario } from '../tipos';
import {
  obtenerSesionGuardada,
  ingresar,
  registrar,
  cerrarSesion,
} from '../servicios/authServicio';
import { alVencerSesion } from '../servicios/apiClient';

interface AuthValor {
  usuario: Usuario | null;
  cargando: boolean;
  login: (email: string, contrasena: string) => Promise<void>;
  registro: (nombre: string, email: string, contrasena: string) => Promise<void>;
  logout: () => Promise<void>;
  actualizarUsuario: (usuario: Usuario) => void;
}

const AuthContext = createContext<AuthValor | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    // Si un token vence, cerrar sesión en toda la app.
    alVencerSesion(() => {
      cerrarSesion().then(() => setUsuario(null));
    });

    // Al arrancar, recuperar la sesión guardada en SecureStore.
    obtenerSesionGuardada()
      .then((sesion) => setUsuario(sesion?.usuario ?? null))
      .finally(() => setCargando(false));
  }, []);

  async function login(email: string, contrasena: string) {
    const sesion = await ingresar(email, contrasena);
    setUsuario(sesion.usuario);
  }

  async function registro(nombre: string, email: string, contrasena: string) {
    const sesion = await registrar(nombre, email, contrasena);
    setUsuario(sesion.usuario);
  }

  async function logout() {
    await cerrarSesion();
    setUsuario(null);
  }

  function actualizarUsuario(nuevo: Usuario) {
    setUsuario(nuevo);
  }

  return (
    <AuthContext.Provider
      value={{ usuario, cargando, login, registro, logout, actualizarUsuario }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValor {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}