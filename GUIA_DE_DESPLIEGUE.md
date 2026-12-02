# Ferretería Guillermo
## Guía de instalación y despliegue en otra computadora

Esta guía instala el proyecto conservando el catálogo y los datos del respaldo definitivo. **No inicies Docker en la computadora nueva hasta haber copiado el respaldo al lugar indicado.**

### 1. Requisitos

- Windows 10 u 11 de 64 bits.
- Docker Desktop instalado y abierto.
- Conexión a Internet durante la primera construcción.
- Al menos 4 GB de RAM disponibles para Docker.

### 2. Copiar el proyecto y el respaldo

1. Copia la carpeta completa del proyecto a la computadora nueva, o clona el repositorio de GitHub.
2. Si clonaste desde GitHub, recuerda que el respaldo de PostgreSQL no está incluido en el repositorio.
3. Desde la computadora original, copia de forma privada el respaldo definitivo `ferreteria_guillermo.backup` a la computadora nueva.
4. En la computadora nueva, coloca el archivo exactamente aquí:

   `restore/ferreteria_guillermo.backup`

   Debe ser el respaldo definitivo que en la computadora original se obtuvo de `ferreteria_final_56productos_20261126.dump` y se copió/renombró a ese destino. **No uses el respaldo antiguo de noviembre 2.**
5. Comprueba que el archivo exista y no esté vacío antes de continuar.

No publiques ni envíes el respaldo a un repositorio público. Contiene información de la base de datos.

### 3. Configurar las variables privadas

Abre PowerShell en la carpeta raíz del proyecto y ejecuta:

```powershell
Copy-Item .env.docker.example .env
notepad .env
```

Completa los valores de `.env`:

- `POSTGRES_DB`: deja `ferreteria_guillermo`.
- `POSTGRES_USER`: deja `postgres`, salvo que tengas una razón para cambiarlo.
- `POSTGRES_PASSWORD`: establece una contraseña segura para la instancia nueva.
- `ADMIN_INITIAL_PASSWORD`: establece una contraseña segura. Solo se usa si la base restaurada no tiene ya una cuenta administradora; **no cambia la contraseña de un administrador que ya venga en el respaldo**.
- `ADMIN_EMAIL`: correo para la creación inicial del administrador, si corresponde.
- `GROQ_API_KEY`: clave de Groq, si se desea activar las recomendaciones IA.
- `GROQ_MODEL`: conserva el valor de ejemplo salvo que se haya configurado otro modelo compatible.
- `VITE_WHATSAPP_PHONE`: número público de WhatsApp con código de país y solo dígitos, por ejemplo el formato `51XXXXXXXXX`.
- Conserva `DB_POOL_SIZE=5` y `DB_SSLMODE=disable` para el despliegue local Docker, salvo que exista una configuración distinta justificada.

Guarda `.env`. No lo subas a GitHub ni lo compartas. No reemplaces el respaldo por una base vacía.

### 4. Primer inicio en la computadora nueva

Asegúrate de que Docker Desktop esté iniciado. Desde la carpeta raíz del proyecto ejecuta:

```powershell
docker compose up -d --build
```

El primer inicio puede tardar mientras Docker descarga imágenes y construye los servicios.

Revisa el estado:

```powershell
docker compose ps
```

Consulta los registros si algún servicio no queda iniciado:

```powershell
docker compose logs --tail 100
```

La restauración automática se ejecuta únicamente cuando PostgreSQL inicializa un volumen de datos nuevo/vacío. El script ahora **detiene la inicialización si falta el respaldo o si no contiene el historial de Flyway**; ya no continúa silenciosamente con el catálogo reducido de 23 productos.

Si la restauración falla, no borres volúmenes ni ejecutes comandos de limpieza. Detente y revisa los registros antes de intentar otra cosa.

### 5. Abrir el sistema

En la computadora nueva abre:

`http://localhost:8083`

Inicia sesión con una cuenta que ya exista en la base de datos restaurada. Las credenciales existentes se conservan con el respaldo; `ADMIN_INITIAL_PASSWORD` no las restablece.

### 6. Configurar o cambiar WhatsApp

Edita `VITE_WHATSAPP_PHONE` en `.env` con el número correcto, incluyendo el código de país y sin espacios. Luego reconstruye el frontend:

```powershell
docker compose up -d --build frontend
```

### 7. Detener y volver a iniciar

Para detener los contenedores sin borrar los datos:

```powershell
docker compose down
```

Para volver a iniciar:

```powershell
docker compose up -d
```

**Nunca ejecutes `docker compose down -v` como método normal para detener el sistema.** La opción `-v` elimina volúmenes y puede borrar la base de datos.

### 8. Crear un respaldo nuevo

Antes de actualizaciones importantes, crea una copia de la base de datos desde PowerShell:

```powershell
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > backup_ferreteria.dump
```

Guarda el archivo en una ubicación privada y segura, fuera del repositorio. Comprueba que el archivo generado tenga un tamaño mayor que cero.

### 9. Actualizar el proyecto

Antes de actualizar:

1. Crea un respaldo de PostgreSQL.
2. Conserva una copia privada de `.env`.
3. Obtén la nueva versión del código.
4. Revisa las instrucciones de esa versión.
5. Reconstruye los servicios:

```powershell
docker compose up -d --build
```

Las migraciones configuradas de Flyway se ejecutan al iniciar el backend.

### 10. Seguridad y conservación de datos

- No publiques `.env`, respaldos ni contraseñas.
- No subas respaldos a GitHub.
- No ejecutes `docker compose down -v`, `docker volume prune` ni `docker system prune --volumes`.
- No elimines volúmenes ni bases de datos para solucionar errores sin revisar primero qué contienen.
- Mantén al menos una copia de seguridad externa y privada.
- El respaldo inicial solo se restaura al inicializar un volumen PostgreSQL vacío.

### 11. Solución de problemas

Consultar el estado:

```powershell
docker compose ps
```

Consultar los registros:

```powershell
docker compose logs --tail 200
```

Reiniciar servicios:

```powershell
docker compose restart
```

Si PostgreSQL informa que falta el respaldo, comprueba que el archivo esté exactamente en `restore/ferreteria_guillermo.backup`. Si el script informa que falta `flyway_schema_history`, verifica que copiaste el respaldo correcto. Si el primer intento de restauración falla, no borres el volumen: conserva los registros y solicita revisión antes de realizar cambios.

---

**Ferretería Guillermo**
Guía de instalación y despliegue.
