Directorio de Comercios

Aplicación móvil para el Centro Comercial, Industrial y de Servicios de Concepción del Uruguay (Entre Ríos). Permite a los vecinos encontrar comercios asociados, ver sus fichas, promociones y reseñas, y a los comercios administrar su ficha, sus promociones y validar los códigos de sus clientes.

Proyecto desarrollado para la materia Desarrollo para Móviles, Tecnicatura Universitaria en Desarrollo Web (UNER, 2do cuatrimestre 2026).

Esta aplicación es el frontend. Necesita la API del proyecto api-directorioComercios corriendo, en local o publicada.

Funcionalidades
Vecinos
Listado de comercios con búsqueda por nombre y descripción.
Filtros por rubro y "Abierto ahora", calculado en el teléfono según los horarios.
Orden "Más cerca" con la distancia en metros o kilómetros (requiere permiso de ubicación).
Mapa con los comercios por rubro.
Ficha del comercio: fotos, video de presentación, horarios, medios de pago, teléfono, WhatsApp, Instagram y cómo llegar.
Favoritos.
Promociones vigentes, próximas y por vencer. Las vencidas no se muestran.
Código para usar una promoción, con QR y texto. Historial en "Mis promociones".
Reseñas: escribir, editar, borrar, reportar y ver la respuesta del comercio. Si no hay conexión, la reseña queda pendiente y se sube después.
Avisos locales de promociones nuevas (de favoritos o de rubros de interés) y de promociones que vencen en menos de 24 horas.
Ingreso con contraseña y reingreso con el bloqueo del teléfono (huella, rostro, patrón o PIN).
Funciona sin conexión con los últimos datos guardados, y avisa cuándo se actualizaron por última vez.
Comercios
Panel con la ficha del comercio: datos, ubicación, medios de pago, horarios de dos tramos por día, fotos y video.
Cierre por vacaciones.
Promociones: crear, editar, dar de baja y ver los usos de cada una.
Responder a las reseñas (una sola respuesta por reseña).
Escanear el código QR del cliente y validar el uso. Pide confirmar la identidad antes de abrir la cámara.
Tecnologías
Expo SDK 57 y React Native
TypeScript
Expo Router (navegación basada en archivos)
Axios para la comunicación con la API
Paquetes de Expo: expo-secure-store (sesión), expo-sqlite con kv-store (caché y preferencias), expo-network, expo-location, expo-camera, expo-image-picker, expo-file-system (API nueva: File, Directory, Paths), expo-local-authentication, expo-notifications (locales), expo-haptics, expo-video, expo-image
Leaflet dentro de una WebView para el mapa
Estructura
app/                      Pantallas (Expo Router)
  (auth)/                 Login y registro
  (tabs)/                 Pestañas: Comercios, Mapa, Promos, Yo
  comercio/[id].tsx       Ficha del comercio
  promocion/[id].tsx      Detalle de promoción con código
  resena/[id].tsx         Escribir o editar reseña
  panel-*.tsx             Panel del comercio
  escanear.tsx            Escaneo de códigos QR
src/
  componentes/            Componentes reutilizables
  constantes/             Colores y URL de la API
  contextos/              Sesión del usuario (AuthContext)
  hooks/                  useComercios, usePromociones, useRed, useAuth
  notificaciones/         Avisos locales
  persistencia/           Base local (SQLite) y caché
  servicios/              Llamadas a la API
  tipos/                  Tipos compartidos con la API
  utils/                  Horarios y distancia
Requisitos
Node.js LTS
npm
Un teléfono con la app Expo Go instalada, o un emulador Android
La API del proyecto api-directorioComercios corriendo
Puesta en marcha
Clonar el repositorio e instalar las dependencias:
bash
git clone <url-del-repositorio>
cd directorioComercios
npm install
Crear un archivo .env en la raíz del proyecto. Solo tiene que tener la URL de la API. Usá la IP de la computadora donde corre la API, no localhost, porque el teléfono no lo resuelve:
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000
Arrancar Expo:
bash
npx expo start -c
Escanear el código QR con Expo Go (o abrirlo en el emulador).

Si cambia la IP de la computadora, hay que actualizar .env y reiniciar con npx expo start -c.

Usuarios de demo

Todos tienen la contraseña demo1234. Los datos vienen de la API de demo.

Email	Rol	Descripción
marta@mail.com	Vecino	Tiene favoritos, códigos y reseñas.
nuevo@demo.ar	Vecino	Cuenta sin datos cargados.
tornillo@demo.ar	Comercio	Ferretería El Tornillo (com-118).
otro.comercio@demo.ar	Comercio	Otro comercio, para probar que no se puede editar lo ajeno.
Compilar el APK

El build de Android se hace con EAS. Antes hay que:

Tener una cuenta en Expo y ejecutar npx eas-cli login.
Vincular el proyecto con npx eas init, que completa extra.eas.projectId en app.json.
Poner la URL pública de la API en eas.json, en el perfil preview, dentro de env.EXPO_PUBLIC_API_URL.
Generar el APK:
bash
npx eas build --platform android --profile preview

El APK se instala y se usa sin Metro ni computadora conectada, siempre que la API esté publicada.

Configuración pendiente
Clave de Google Maps. app.json todavía tiene REEMPLAZAR_CLAVE_GOOGLE_MAPS. El mapa actual usa Leaflet y no la necesita. Si se decide usar react-native-maps, hay que crear la clave en Google Cloud.
Plugin de react-native-maps en app.json. No se usa; se puede quitar junto con el paquete.
Limitaciones conocidas
Notificaciones push desde el servidor no están implementadas. Los avisos son locales y se programan desde la app.
Fotos en las reseñas no están soportadas: la API no las admite.
Editar y borrar reseñas sin conexión no funciona. Solo se pueden crear sin conexión.
Las reseñas rechazadas por la API se descartan de la cola y se informan una vez.
Ubicación del comercio: se toma con el GPS del teléfono, no se elige en un mapa.
Distancias en línea recta, no por calles.
Expo Go no muestra el ícono ni la pantalla de carga propios: se ven solo en el APK.
Documentación relacionada
Repositorio de la API: api-directorioComercios (incluye README.md, docs/SPECIFICATION.md y docs/NOTIFICATIONS.md).
Documento de requisitos: PRD del Centro Comercial de Concepción del Uruguay.
Licencia

Proyecto académico. Sin licencia asignada todavía.