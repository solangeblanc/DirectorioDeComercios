import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { obtenerMisUsos, obtenerPromocion } from '../src/servicios/promocionesServicio';
import { formatearFecha } from '../src/componentes/ListaResenas';
import { programarAvisosVencimiento } from '../src/notificaciones/avisos';
import { guardarCache, leerCache } from '../src/persistencia/cache';
import { UsoDePromocion, Promocion } from '../src/tipos';
import { COLORES } from '../src/constantes/colores';

const CLAVE = 'mis_codigos';

interface Item {
  uso: UsoDePromocion;
  promo: Promocion | null;
}

function formatearSync(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

export default function MisCodigosScreen() {
  const { usuario } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sinConexion, setSinConexion] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<string | null>(null);

  useEffect(() => {
    if (usuario) cargar();
    else setCargando(false);
  }, [usuario?.id]);

  async function cargar(desdeRefresh = false) {
    if (desdeRefresh) setRefrescando(true);
    setError(null);

    // Primero se muestra lo guardado, así se ve algo aunque no haya red.
    const guardado = await leerCache<Item[]>(CLAVE).catch(() => null);
    if (guardado) {
      setItems(guardado.valor);
      setUltimaSync(guardado.actualizado);
      setCargando(false);
    }

    try {
      const usos = await obtenerMisUsos();
      // Pide el título de cada promoción. Si alguna falla, igual se muestra el código.
      const conPromo = await Promise.all(
        usos.map(async (uso) => {
          try {
            return { uso, promo: await obtenerPromocion(uso.promocionId) };
          } catch {
            return { uso, promo: null };
          }
        })
      );
      setItems(conPromo);
      setSinConexion(false);
      setUltimaSync(new Date().toISOString());
      await guardarCache(CLAVE, conPromo).catch(() => {});
      if (usuario?.avisosActivos) {
        programarAvisosVencimiento(conPromo);
      }
    } catch (e: any) {
      if (guardado) {
        setSinConexion(true);
      } else {
        setError(e.message);
      }
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }

  if (!usuario) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>Ingresá para ver tus códigos de promociones.</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => router.push('/(auth)/login')}>
          <Text style={estilos.botonTexto}>Ingresar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.textoError}>{error}</Text>
        <TouchableOpacity style={estilos.boton} onPress={() => cargar()}>
          <Text style={estilos.botonTexto}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      {sinConexion && (
        <View style={estilos.banner}>
          <Text style={estilos.bannerTexto}>
            Sin conexión. Mostrando tus códigos guardados
            {ultimaSync ? ` del ${formatearSync(ultimaSync)}` : ''}.
          </Text>
        </View>
      )}

      <FlatList
        contentContainerStyle={items.length === 0 ? estilos.centrado : estilos.lista}
        data={items}
        keyExtractor={(item) => item.uso.id}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => cargar(true)}
            tintColor={COLORES.primario}
          />
        }
        ListEmptyComponent={
          <View style={estilos.vacio}>
            <Text style={estilos.vacioIcono}>🏷️</Text>
            <Text style={estilos.texto}>
              Todavía no generaste códigos. Entrá a una promoción y tocá "Mostrar mi código".
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const usado = item.uso.validadoEn !== null;
          return (
            <TouchableOpacity
              style={estilos.tarjeta}
              onPress={() => router.push(`/promocion/${item.uso.promocionId}`)}
            >
              <View style={estilos.tarjetaInfo}>
                <Text style={estilos.titulo}>{item.promo?.titulo ?? 'Promoción'}</Text>
                <Text style={estilos.codigo}>{item.uso.codigo}</Text>
                <Text style={[estilos.estado, usado ? estilos.estadoUsado : estilos.estadoPendiente]}>
                  {usado
                    ? `Usado el ${formatearFecha(item.uso.validadoEn!)}`
                    : 'Sin usar. Mostralo en el mostrador.'}
                </Text>
              </View>
              <Text style={estilos.flecha}>›</Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: COLORES.fondo },
  lista: { padding: 12, gap: 8 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: COLORES.fondo },
  vacio: { alignItems: 'center', gap: 12, padding: 24 },
  vacioIcono: { fontSize: 48 },
  texto: { fontSize: 15, color: COLORES.textoSecundario, textAlign: 'center' },
  textoError: { fontSize: 15, color: COLORES.error, textAlign: 'center' },
  banner: {
    backgroundColor: COLORES.secundarioClaro, marginHorizontal: 12, marginTop: 8,
    padding: 10, borderRadius: 8,
  },
  bannerTexto: { fontSize: 13, color: COLORES.texto, textAlign: 'center' },
  boton: { backgroundColor: COLORES.primario, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 14 },
  botonTexto: { color: COLORES.blanco, fontWeight: 'bold', fontSize: 15 },
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORES.blanco,
    borderRadius: 12, padding: 16, borderWidth: 1, borderColor: COLORES.borde,
  },
  tarjetaInfo: { flex: 1, gap: 4 },
  titulo: { fontSize: 16, fontWeight: 'bold', color: COLORES.texto },
  codigo: { fontSize: 14, fontWeight: '600', color: COLORES.primario, letterSpacing: 2 },
  estado: { fontSize: 13 },
  estadoPendiente: { color: COLORES.exito },
  estadoUsado: { color: COLORES.textoSecundario },
  flecha: { fontSize: 20, color: COLORES.textoSecundario, marginLeft: 8 },
});