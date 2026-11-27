# Ferretería Guillermo
## Guía de instalación y despliegue

### 1. Requisitos

- Windows 10 u 11 de 64 bits.
- Docker Desktop instalado y funcionando.
- Conexión a Internet durante la primera construcción.
- Al menos 4 GB de RAM disponibles para Docker.

### 2. Preparar el proyecto

1. Copiar la carpeta completa del proyecto a la computadora.
2. Abrir Docker Desktop y esperar a que esté iniciado.
3. Abrir PowerShell dentro de la carpeta del proyecto.
4. Crear el archivo de configuración:

```powershell
Copy-Item .env.docker.example .env
```

5. Editar `.env` y configurar:
   - POSTGRES_DB
   - POSTGRES_USER
   - POSTGRES_PASSWORD
   - ADMIN_INITIAL_PASSWORD
   - ADMIN_EMAIL
   - VITE_WHATSAPP_PHONE

Las contraseñas deben ser seguras y privadas.

### 3. Restaurar la base de datos

Si se desea conservar el catálogo y los datos existentes:

1. Copiar el respaldo PostgreSQL proporcionado a:

   `restore/ferreteria_guillermo.backup`

2. Hacerlo antes del primer inicio de Docker.
3. No modificar ni publicar el archivo de respaldo.

La restauración se realiza automáticamente cuando PostgreSQL inicializa un volumen vacío.

El respaldo debe incluir `flyway_schema_history`.

Si no se proporciona respaldo, se inicializará una base nueva con los datos de catálogo definidos para Docker.

### 4. Iniciar el sistema

Desde la carpeta raíz:

```powershell
docker compose up -d --build
```

Consultar el estado:

```powershell
docker compose ps
```

Consultar los registros:

```powershell
docker compose logs --tail 100
```

### 5. Acceder al sistema

Abrir en el navegador:

http://localhost:8083

El frontend se comunica con el backend mediante la configuración interna de Docker.

### 6. Configurar WhatsApp

Editar `.env` y establecer:

`VITE_WHATSAPP_PHONE=51XXXXXXXXX`

Reemplazar las X por el número real, incluyendo el código de país y sin espacios.

Después reconstruir el frontend:

```powershell
docker compose up -d --build frontend
```

### 7. Conservar los datos

La base de datos utiliza un volumen persistente de Docker.

Para detener los servicios:

```powershell
docker compose down
```

Para volver a iniciarlos:

```powershell
docker compose up -d
```

IMPORTANTE:

No ejecutar:

```powershell
docker compose down -v
```

Este comando elimina los volúmenes asociados y puede borrar la información almacenada.

### 8. Respaldar la base de datos

Crear un respaldo desde PowerShell:

```powershell
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > backup_ferreteria.dump
```

Guardar el archivo en una ubicación segura, fuera del repositorio.

### 9. Actualizar el sistema

Antes de actualizar:

1. Crear un respaldo de PostgreSQL.
2. Conservar una copia de `.env`.
3. Obtener la nueva versión del proyecto.
4. Revisar sus instrucciones de actualización.

Reconstruir los servicios:

```powershell
docker compose up -d --build
```

Las migraciones Flyway se ejecutan automáticamente al iniciar el backend.

### 10. Seguridad

- No publicar `.env`.
- No subir respaldos a GitHub.
- No compartir contraseñas.
- No eliminar volúmenes sin verificar su contenido.
- Mantener copias de seguridad externas.
- La restauración inicial solo se ejecuta sobre un volumen PostgreSQL vacío.

### 11. Solución de problemas

Consultar los servicios:

```powershell
docker compose ps
```

Consultar registros:

```powershell
docker compose logs --tail 200
```

Reiniciar servicios:

```powershell
docker compose restart
```

Si falla la restauración inicial, detenerse y revisar los registros antes de intentar nuevamente. No eliminar volúmenes que puedan contener información útil.

---

**Ferretería Guillermo**

Guía de instalación y despliegue del sistema.
