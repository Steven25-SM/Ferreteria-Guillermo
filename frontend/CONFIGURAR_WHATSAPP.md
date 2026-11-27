# WhatsApp — Ferretería Guillermo

1. En `frontend/` crea un archivo `.env`.
2. Añade `VITE_WHATSAPP_PHONE=51XXXXXXXXX` sustituyendo las X por el número real de la ferretería. **No uses el número que aparecía en la captura de la web odontológica.**
3. Reinicia Vite (`npm run dev`) para que lea el número.

El botón flotante abre WhatsApp con una consulta general. El botón del carrito arma este mensaje (sin importes ni reservas):

```
Hola, me interesan estos productos:

- Chapa 3 golpes Forte x2
- Guantes Clute rojo x1
- Interruptor Veto simple x3

Quedo atento. Gracias.
```

**Alcance:** se retira el flujo de compra online del frontend. No se envían pedidos ni pagos al backend al hacer una consulta. Se conserva la venta presencial administrativa con sus métodos de cobro. Las tablas y API de pedidos anteriores siguen existentes por compatibilidad, pero no se usan desde el flujo público.
