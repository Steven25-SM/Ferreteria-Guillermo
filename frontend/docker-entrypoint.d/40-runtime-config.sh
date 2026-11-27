#!/bin/sh
set -eu

# WhatsApp phone is public configuration, injected at runtime by Render or Compose.
phone="$(printf '%s' "${VITE_WHATSAPP_PHONE:-}" | tr -cd '0-9')"
printf 'window.FG_CONFIG = { whatsappPhone: "%s" };\n' "$phone" > /usr/share/nginx/html/runtime-config.js
