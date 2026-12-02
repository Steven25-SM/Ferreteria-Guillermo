# Boletas, facturas y correo

Nombre comercial informado: **Ferreterías Guillermo**. RUC informado por el propietario: **10081475771**. No se consultó ni certificó su estado tributario o razón social legal.

## Flujo implementado

1. Al informar el código de pago, el comprador elige boleta o factura e indica el correo del comprobante y sus datos. Para factura se solicitan RUC de 11 dígitos, razón social y dirección fiscal. El correo puede ser distinto al de su cuenta.
2. Administración verifica el pago y después marca el pedido como entregado. El stock solo se descuenta una vez, al verificar el pago.
3. Como el negocio emite en el **portal de SUNAT**, el operador emite allí el documento y adjunta su PDF y número en el detalle del pedido. La aplicación no inicia sesión en SUNAT ni genera una factura tributaria por su cuenta.
4. Cuando coinciden pago confirmado, pedido entregado, PDF adjunto y correo del negocio configurado, el PDF se envía automáticamente al correo indicado. Si falta algo, se muestra el motivo pendiente.

El resumen interno de compra sigue disponible, identificado como **sin validez tributaria**. No se presenta como un documento aceptado por SUNAT. La carga de un PDF tampoco comprueba por sí misma su autenticidad; el operador debe adjuntar el emitido en el portal para ese comprador.

## Configurar los correos reales

La entrega está **deshabilitada para correos reales** hasta configurar el SMTP de una cuenta del negocio. No se envió correo a terceros durante las pruebas.

1. Copia `backend/billing-config.example.json` a `work/local-runtime/billing-config.json`, fuera de los archivos que se comparten del proyecto.
2. Completa servidor, puerto, usuario, contraseña de aplicación del proveedor cuando corresponda y remitente autorizado. Mantén TLS y autenticación habilitados de acuerdo con la configuración de tu servicio de correo. No pongas esas contraseñas en el código ni las compartas en el chat.
3. Establece `BILLING_EMAIL_ENABLED` en `true` solo cuando estén correctos los datos.
4. Ejecuta `INICIAR-SISTEMA-LOCAL.ps1 -RestartBackend`. El cargador admite únicamente las variables del ejemplo.

El estado **Correo enviado** significa que el servidor SMTP aceptó el mensaje; no garantiza que haya llegado a la bandeja de entrada. Si falla, se conserva el PDF y se puede reintentar desde administración. No se vuelve a enviar un registro ya marcado como enviado. Los documentos son privados: el comprador solo descarga los de sus propios pedidos y administración requiere su acceso autorizado.

## Verificaciones

Se probaron datos de factura inválidos y válidos, RUC del emisor, PDF privado, acceso del comprador, espera de la entrega y envío con archivo adjunto a un receptor SMTP **local de pruebas**. El receptor no entregó mensajes fuera de la laptop. Después se detuvo y se dejó deshabilitado el envío real.

Para emisión automática de documentos tributarios, además de este flujo, se necesita integrar el sistema de emisión electrónica correspondiente con las credenciales/certificados del emisor o un proveedor autorizado. No basta con copiar la apariencia de una boleta o factura.

Referencias oficiales: [Factura electrónica en SEE-SOL](https://www.gob.pe/institucion/sunat/pages/7309-emitir-factura-electronica-sistema-de-emision-electronica-sol), [Boleta de venta electrónica](https://cpe.sunat.gob.pe/tipos_de_comprobantes/boleta).
