# Acceso por Internet · APK 1.3

Web: https://education-sacramento-moses-share.trycloudflare.com/login

Administración: https://education-sacramento-moses-share.trycloudflare.com/admin/login

La APK 1.3 incorpora esa dirección HTTPS. El celular puede usar otra Wi-Fi o datos móviles; no tiene que estar en la red de la laptop.

**Este es un enlace temporal de prueba.** La laptop debe seguir encendida, conectada a Internet y ejecutando PostgreSQL, el backend, la web y el túnel. No es un alojamiento independiente ni permanente.

Si apagas la laptop o se detiene el túnel, ejecuta `INICIAR-ACCESO-INTERNET.ps1` desde el proyecto. Si el enlace anterior ya no funciona, el script crea otro y compila una APK con la nueva dirección: debes instalar esa actualización. El script usa el SDK y JDK de esta laptop y conserva la clave de desarrollo local.

Para mantener la misma dirección tras reinicios, o usar la tienda con la laptop apagada, será necesario configurar un dominio/túnel permanente o un hosting con Java y PostgreSQL en una cuenta del propietario. No se contrató ni configuró un servicio de pago.

Las cuentas de prueba siguen siendo las de `CREDENCIALES-LOCALES.md`. Los precios y existencias siguen siendo de demostración. El QR de Yape proporcionado se muestra tal como fue entregado; no se verificó el titular ni se efectuaron pagos. No se configuró un QR de Plin.

El enlace se creó con el ejecutable oficial de Cloudflare `cloudflared` 2026.11.3. [Limitaciones de los enlaces temporales](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
