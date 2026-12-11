import * as SecureStore from 'expo-secure-store';
import apiClient from './apiClient';
import { ENDPOINTS } from '../constantes/api';
import { Sesion, Usuario } from '../tipos';

export async function registrar(
  nombre: string,
  email: string,
  contrasena: string
): Promise<Sesion> {
  const { data } = await apiClient.post<{ datos: Sesion }>(ENDPOINTS.registro, {
    nombre,
    email,
    contrasena,
  });
  await guardarSesion(data.datos);
  return data.datos;
}

export async function ingresar(
  email: string,
  contrasena: string
): Promise<Sesion> {
  const { data } = await apiClient.post<{ datos: Sesion }>(ENDPOINTS.ingreso, {
    email,
    contrasena,
  });
  await guardarSesion(data.datos);
  return data.datos;
}

export async function cerrarSesion(): Promise<void> {
  await SecureStore.deleteItemAsync('token');
  await SecureStore.deleteItemAsync('usuario');
}

export async function obtenerSesionGuardada(): Promise<Sesion | null> {
  const token = await SecureStore.getItemAsync('token');
  const usuarioStr = await SecureStore.getItemAsync('usuario');
  if (!token || !usuarioStr) return null;
  return { token, usuario: JSON.parse(usuarioStr) };
}

async function guardarSesion(sesion: Sesion): Promise<void> {
  await SecureStore.setItemAsync('token', sesion.token);
  await SecureStore.setItemAsync('usuario', JSON.stringify(sesion.usuario));
}