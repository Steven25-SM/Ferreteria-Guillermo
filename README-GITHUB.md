# Ferretería Guillermo: web y Android

Sistema React/Vite, API Spring Boot con PostgreSQL y aplicación Android Java/WebView. El catálogo de prueba contiene 63 artículos con fotografías, incluidos herramientas, construcción y limpieza. Las fuentes de las fotos nuevas están en `FOTOS-PRODUCTOS-NUEVOS.md`.

## Preparar una copia del repositorio

1. Instalar Node.js, Java 21, Maven y PostgreSQL 16. Para Android, instalar el SDK indicado en `android/compilar-apk.ps1`.
2. En `frontend`, ejecutar `npm ci`. Descargar los pesos indicados en `frontend/public/models/README.md` antes de ejecutar `npm run build -- --configLoader native`.
3. En `backend`, ejecutar `mvn package` y copiar `target/ferreteria-backend-2.0.0.jar` a `runtime/ferreteria-backend.jar` (crear `runtime` si no existe).
4. En Windows, ejecutar `INICIAR-SISTEMA-LOCAL.ps1`. Ajustar los parámetros `-Jdk` y `-Postgres` si las instalaciones están en otras carpetas. El script crea una base de prueba independiente y genera contraseñas aleatorias únicamente para instalaciones nuevas. Las cuentas existentes se conservan. Sus credenciales se guardan en el archivo privado `accounts.json` del directorio de ejecución, fuera del código versionado.
5. Para acceso externo, instalar el ejecutable oficial de Cloudflare como `runtime/cloudflared.exe` y ejecutar `INICIAR-ACCESO-INTERNET.ps1`. El enlace de prueba puede cambiar; el script actualiza el código Android. Compilar e instalar la APK con la dirección vigente.

La dirección temporal que aparece en la documentación y en Android corresponde a la prueba de esta laptop. No es alojamiento permanente. El sistema debe mantenerse encendido.

## Funciones incluidas

- Catálogo, carrito, cuentas de clientes e inventario administrativo.
- Búsqueda por foto y código, filtrada por familia de producto.
- Recomendaciones con productos disponibles y perfil editable con fotografía.
- QR Yape proporcionado por el propietario y revisión manual del pago.
- Datos para boleta/factura y carga privada del PDF emitido realmente en el portal SUNAT. No emite comprobantes tributarios automáticamente.
- Envío por correo configurable; desactivado hasta configurar SMTP privado.

## Archivos privados y seguridad

No se versionan bases de datos, contraseñas, configuración SMTP real, comprobantes, claves de firma, APK compiladas, dependencias ni pesos ONNX. Ver `GUIA_MOVIL.md`, `COMPROBANTES-Y-CORREO.md` y las plantillas de configuración.

Las rutas administrativas exigen un token ADMIN. Las contraseñas usan BCrypt; el registro público solo crea clientes. Antes de operar con datos reales deben sustituirse las credenciales de prueba, añadirse doble factor, revocación inmediata al retirar permisos, denegación por defecto para nuevas rutas y una auditoría de seguridad completa. Los precios y existencias iniciales son ejemplos.
