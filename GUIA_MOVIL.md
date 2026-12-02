# Ferretería Guillermo · APK 1.3

Instala `Ferreteria-Guillermo-v1.3.apk` como actualización de la APK anterior. Conserva el icono proporcionado, el identificador de aplicación y la firma local; su versión Android es 1.3.0 (código 4).

## Acceso desde otras redes

La app abre directamente https://education-sacramento-moses-share.trycloudflare.com/login. Puede usar datos móviles u otra Wi-Fi. Las cuentas anteriores se mantienen; están en `CREDENCIALES-LOCALES.md`.

Es un enlace HTTPS temporal de prueba. La laptop debe mantener activos el sistema y `cloudflared`. Si se apaga o se detiene el túnel, el enlace deja de servir. `INICIAR-ACCESO-INTERNET.ps1` inicia el sistema y reutiliza el enlace si sigue activo; si debe crear uno nuevo, actualiza la dirección del código Android y compila otra APK que tendrás que instalar. Revisa `ACCESO-INTERNET.md`.

Para una dirección fija y funcionamiento con la laptop apagada se necesita un hosting o un túnel permanente con dominio en una cuenta del propietario. Esta entrega no contrata alojamiento ni garantiza disponibilidad permanente. El túnel se creó con el ejecutable oficial `cloudflared` 2026.11.3.

## Buscar productos en administración

Abre el menú administrativo y elige **Buscar producto**. También hay un botón en Inventario.

- **SKU, código o nombre:** devuelve coincidencias con precio, stock, estado y alternativas de la misma categoría. Un SKU, ID o código de fabricante registrado identifica el artículo de forma exacta.
- **Tomar foto / Subir foto o captura:** compara el aspecto de la imagen con las fotos del catálogo usando CLIP q8 en el propio dispositivo. Muestra posibles coincidencias ordenadas por similitud; confirma la marca, presentación y SKU antes de registrar una venta.
- **Escanear código:** usa la cámara para leer códigos de barras o QR. También puedes subir una imagen del código. Si el fabricante todavía no está asociado, abre Editar producto y guarda su código en el nuevo campo opcional.
- Los resultados incluyen acciones para editar el artículo, consultar su historial y ajustar existencias. La foto no modifica automáticamente precios ni stock.

El primer análisis visual descarga aproximadamente 115 MB entre modelo y WebAssembly. El navegador puede almacenarlos en caché. Las fotos de búsqueda no se envían a un servicio de IA externo. Se precalcularon descriptores de las 63 fotografías existentes; las imágenes nuevas pueden calcularse durante la consulta. Las imágenes remotas nuevas deben permitir su lectura desde el navegador.

El parecido visual es una sugerencia, no una probabilidad de que el producto sea idéntico. Se probó una foto del catálogo de pintura amarilla: ese artículo apareció primero y se mostraron pinturas similares. No se garantiza reconocer todos los objetos, ángulos o presentaciones.

## Perfil y QR

En **Mi perfil** puedes editar nombre, correo y celular, seleccionar una foto, verla antes de guardar y quitarla. La foto se recorta al centro y se reduce a 320 × 320 en el navegador. Se guarda en la base de datos de esa cuenta; no depende solo del almacenamiento del teléfono. El servidor valida el formato, dimensiones y tamaño.

La pantalla de Yape muestra exactamente el JPG del QR proporcionado, sin redibujar su contenido. No se comprobó el titular ni se efectuó ningún pago. Se retiró el número anterior, que no se podía vincular con este QR. Plin queda pendiente de su propio QR, para no reutilizar uno de Yape por error.

Los precios y las existencias actuales siguen siendo datos de demostración. El QR es visible, pero los pedidos de ejemplo no deben pagarse. El pago declarado siempre requiere revisión administrativa; mostrar el QR o ingresar un código no confirma una transferencia.

## Ejecución y datos

Desde PowerShell, en esta carpeta:

```powershell
.\INICIAR-SISTEMA-LOCAL.ps1
```

La web local queda en http://localhost:5173/login. Para el acceso por Internet utiliza además el script indicado arriba. Se requieren Node.js, Java 21 y PostgreSQL 16, instalados en esta laptop.

La base independiente es `ferreteria_guillermo_local`, en `work/local-runtime/pgdata`, puerto 55432 y escucha solo en 127.0.0.1. No se modificaron bases anteriores del puerto 5432. Conserva esa carpeta para mantener los datos y la configuración privada. El backend escucha solo en 127.0.0.1:8080; el servidor Node sirve la web y reenvía las API.

La entrega contiene el backend compilado en `runtime/ferreteria-backend.jar`, la web en `frontend/dist`, el modelo en `frontend/public/models` y `servidor-local.mjs`, que no necesita instalar paquetes para arrancar. Los pesos del modelo no se duplican dentro de `dist/models` en el ZIP: el servidor los entrega directamente desde `public/models`.

## Desarrollo

Web: `npm.cmd ci` y `npm.cmd run build -- --configLoader native` en `frontend`.

Backend: `mvn package` con Java 21; copia el JAR resultante a `runtime/ferreteria-backend.jar`. Las migraciones nuevas agregan foto de perfil y código de fabricante sin reemplazar los registros existentes.

APK: abre `android` en Android Studio o ejecuta `android/compilar-apk.ps1`. El script usa JDK 21, SDK Platform `android-37.0` y Build Tools 36.0.0. Conserva `android/build/debug.jks` de esta laptop para firmar actualizaciones de la APK instalada; no se incluye en el ZIP.

La cámara se solicita al usuario al tomar una foto o usar el escáner. La APK limita el permiso de video al origen de su servidor y el proveedor de cámara solo comparte un archivo temporal. No solicita micrófono.

## Comprobaciones

- Compilación web, backend y APK; firma y manifiesto de Android 1.3.0 verificados.
- Búsqueda administrativa protegida por autenticación; precio, stock y alternativas por SKU y código de fabricante.
- Registro y sesión de clientes; actualización, persistencia y eliminación de foto; foto inválida rechazada.
- Foto de producto analizada en el navegador desde el enlace público, con resultado correcto en primer lugar.
- Decodificación de una imagen QR con un SKU usando la misma librería del escáner.
- QR de pago idéntico al archivo enviado y visible en el pedido del cliente.
- Acceso HTTPS público; cookies de sesión/CSRF con Secure en HTTPS y límite de intentos de acceso.
- Vista de 390 × 844 para búsqueda y perfil, además de la comprobación de inventario y pedidos de la versión anterior.

No se instaló esta APK en el teléfono físico del usuario. La cámara real, los permisos de Android y la lectura de códigos sobre un envase deben probarse en ese teléfono. Las pruebas unitarias Maven del repositorio siguen bloqueadas por las restricciones de acceso del compilador en este entorno; sí se ejecutaron las comprobaciones funcionales de API y navegador descritas.

Referencias: [Transformers.js](https://huggingface.co/docs/transformers.js/api/pipelines), [modelo CLIP](https://huggingface.co/Xenova/clip-vit-base-patch32), [ZXing Browser](https://github.com/zxing-js/browser) y [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).


## Mejoras finales de la versión 1.3

La búsqueda visual filtra por tipo de artículo, no por categoría amplia: lijas con lijas y pinturas con pinturas. Las alternativas del resultado también respetan ese tipo. Si la detección no es clara se puede corregir con el selector de tipo. El inicio muestra recomendaciones disponibles desde el primer uso; después usa consultas, búsquedas y carrito para sugerir artículos de los tipos de interés, sin afirmar compras conjuntas que no existen.

En el pago se añadieron datos de boleta/factura y correo. El comprobante tributario se adjunta desde lo emitido por el operador en el portal de SUNAT y el sistema prepara su envío tras la entrega. El correo real requiere configuración SMTP y está deshabilitado al entregar. Consulta COMPROBANTES-Y-CORREO.md.
