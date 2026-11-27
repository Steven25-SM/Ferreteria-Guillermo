# Compila React/Vite.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_WHATSAPP_PHONE=
ENV VITE_WHATSAPP_PHONE=${VITE_WHATSAPP_PHONE}
RUN npm run build

# Nginx sirve el SPA y reenvía /api al backend.
FROM nginx:stable-alpine
ENV PORT=80
ENV NGINX_ENVSUBST_FILTER=^(BACKEND_URL|PORT)$

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker-entrypoint.d/ /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/*.sh
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80 10000
