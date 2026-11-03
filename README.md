# Guía breve de despliegue local — Ferretería Guillermo

**Proyecto de tesis · Prototipo funcional · Windows**

Esta guía permite ejecutar el frontend (React + Vite), el backend (Spring Boot) y la base de datos (PostgreSQL) en una computadora diferente. **Es una guía de ejecución local, no de publicación en un servidor de producción.**

## 1. Archivos necesarios

- **Carpeta del proyecto** (`Guillermo`): contiene `backend`, `frontend`, las imágenes y las migraciones SQL.
- `Credenciales Guillermo.zip`: contiene `backend/.env.properties` y `frontend/.env`. Si esos archivos ya están en la carpeta del proyecto, no hace falta copiarlos de nuevo.
- `ferreteria_guillermo.backup`: respaldo de PostgreSQL con productos, precios, stock y demás registros. **En la estructura mostrada, este archivo ya está en la raíz de la carpeta del proyecto, junto a `backend` y `frontend`. Esa ubicación es correcta.**

## 2. Programas que debe instalar la persona que lo ejecutará

1. **Java JDK 21** (comprobar con `java -version`).
2. **Apache Maven** (comprobar con `mvn -version`).
3. **Node.js 22.12 o posterior** y npm (comprobar con `node -v` y `npm -v`).
4. **PostgreSQL**, con su servicio iniciado.
5. **pgAdmin 4**, recomendado para crear y restaurar la base de datos.

La primera instalación de dependencias requiere acceso a Internet. No es obligatorio instalar VS Code ni IntelliJ para ejecutar el proyecto.

## 3. Ubicar la carpeta del proyecto y colocar las credenciales

Coloque la **carpeta del proyecto** (`Guillermo`) en Documentos (como se muestra en la captura), o en otra ubicación que prefiera. Su estructura debe quedar así:

```text
Documentos\Guillermo\
├── .git\
├── backend\
│   ├── .env.properties
│   ├── pom.xml
│   └── src\main\resources\application.properties
├── frontend\
│   ├── .env
│   ├── package.json
│   └── public\images\products\
├── .gitignore
└── ferreteria_guillermo.backup
```

Si tiene la carpeta o el archivo comprimido de **Credenciales Guillermo**, extráigalo cuando corresponda y **copie los archivos, no las carpetas completas**, a estas ubicaciones:

| Archivo de credenciales | Destino exacto |
| --- | --- |
| `Credenciales Guillermo/backend/.env.properties` | `Guillermo/backend/.env.properties` |
| `Credenciales Guillermo/frontend/.env` | `Guillermo/frontend/.env` |

Si Windows pregunta si desea reemplazar los archivos, compruebe primero su contenido; si son los mismos, no hace falta reemplazarlos. **No debe crear carpetas anidadas como `Guillermo/backend/backend`.** Active «Mostrar elementos ocultos» o «Extensiones de nombre de archivo» si no ve los `.env`.

**¿Qué es cada archivo?** `frontend/.env` configura el número de WhatsApp (`VITE_WHATSAPP_PHONE`). `backend/.env.properties` contiene `ADMIN_INITIAL_PASSWORD` y opcionalmente `GROQ_API_KEY`. Groq no es obligatorio para iniciar el sistema; existe un mecanismo local alternativo de recomendaciones. Si se entrega a terceros, use contraseñas propias de prueba y retire claves de API privadas.

## 4. Configurar PostgreSQL

1. Abra pgAdmin 4 y conecte el servidor de PostgreSQL con **la contraseña que se eligió al instalar PostgreSQL en esa computadora**.
2. En el servidor, cree una base de datos vacía llamada exactamente `ferreteria_guillermo` (clic derecho en **Databases → Create → Database...**).
3. Haga clic derecho sobre la base recién creada → **Restore...** → elija el archivo `Documentos\Guillermo\ferreteria_guillermo.backup` (formato Custom) → **Restore**. Espere a que termine sin errores. **El backup puede quedarse en la raíz de `Guillermo`; no se debe meter en `backend` ni `frontend`.**
4. Si **no** tiene el `.backup`, puede continuar: al ejecutar el backend, Flyway creará las tablas y categorías automáticamente, **pero no aparecerán los productos ni el stock que existían en la computadora original**. Las imágenes por sí solas no crean productos en PostgreSQL.

**Importante:** restaure el respaldo **antes de iniciar el backend por primera vez**. No importe a una base que ya tenga tablas creadas por el programa, para evitar conflictos de tablas y registros duplicados. Si se importó un respaldo completo que incluye `flyway_schema_history`, Flyway reconocerá las migraciones ya ejecutadas.

### Cómo crear el respaldo si todavía no se tiene

En pgAdmin 4, clic derecho en `ferreteria_guillermo` → **Backup...** → indique un nombre como `ferreteria_guillermo.backup` → formato **Custom** → **Backup**. Verifique que la operación haya terminado correctamente. **En tu captura, el archivo ya existe en Documentos\Guillermo, así que no hace falta repetir este paso si el respaldo se generó correctamente.** Antes de entregar públicamente el proyecto, utilice una copia con **datos ficticios o anonimizados**, no ventas ni datos personales de clientes reales.

## 5. Cambiar la contraseña de PostgreSQL en el backend

Abra este archivo con Bloc de notas o VS Code:

`Guillermo/backend/src/main/resources/application.properties`

Localice estas líneas y configure los valores de **esa computadora**:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/ferreteria_guillermo
spring.datasource.username=postgres
spring.datasource.password=TU_CONTRASENA_DE_POSTGRESQL
```

Sustituya `TU_CONTRASENA_DE_POSTGRESQL` por la contraseña real del usuario `postgres`, sin comillas. Si utiliza otro usuario, cambie también `spring.datasource.username`.

### Único ajuste para que funcione `.env.properties`

En **el mismo archivo** `application.properties`, agregue esta línea (si no está):

```properties
spring.config.import=optional:file:./.env.properties
```

**Explicación sencilla:** colocar `.env.properties` en `backend` no basta; Spring Boot no lo carga automáticamente. Esa línea le indica que lo lea. La ruta funciona con los comandos de esta guía porque se arranca Maven **desde la carpeta `backend`**.

En `Guillermo/backend/.env.properties`, establezca una contraseña inicial de administrador con **12 caracteres o más**, por ejemplo:

```properties
ADMIN_INITIAL_PASSWORD=CAMBIAR_POR_UNA_CLAVE_PROPIA_DE_12_O_MAS
GROQ_API_KEY=
```

No necesita Groq para una demostración básica. **Si el respaldo ya contiene una cuenta de administrador, `ADMIN_INITIAL_PASSWORD` no sustituye su contraseña existente**; deberá ingresar con las credenciales del administrador guardado en el respaldo. Solo se crea el administrador inicial cuando aún no existe uno en la base de datos.

## 6. Ejecutar el backend

En el Explorador de archivos, entre a `Documentos\Guillermo\backend`, escriba `powershell` en la barra de direcciones y presione Enter. En esa consola ejecute:

```powershell
mvn spring-boot:run
```

Si todo funciona, el backend se iniciará en **http://localhost:8080**. Mantenga esa ventana abierta. Si aparece un error de autenticación de PostgreSQL, revise la contraseña del paso 5; si aparecen errores al crear el administrador, revise `ADMIN_INITIAL_PASSWORD` y la carga de `.env.properties`.

## 7. Ejecutar el frontend

En el Explorador de archivos, entre a `Documentos\Guillermo\frontend`, escriba `powershell` en la barra de direcciones y presione Enter. En esa segunda consola ejecute:

```powershell
npm ci
npm run dev
```

Abra la URL que muestre Vite; normalmente será **http://localhost:5173**. El proxy de Vite dirige las solicitudes `/api` hacia `http://localhost:8080`, por lo que **ambos programas deben estar ejecutándose a la vez**.

Si desea cambiar el número de WhatsApp, edite `Guillermo/frontend/.env`:

```properties
VITE_WHATSAPP_PHONE=51XXXXXXXXX
```

Use el código del país seguido del número, solo dígitos; reinicie Vite después de modificarlo.

## 8. Verificaciones finales

- La página carga en `http://localhost:5173`.
- El catálogo muestra productos **solo si el respaldo o la base tiene registros**.
- Las imágenes se encuentran en `Guillermo/frontend/public/images/products/`; sus nombres deben coincidir con las rutas `image_url` de la base de datos.
- El administrador puede iniciar sesión con la cuenta correspondiente a la base de datos instalada.
- El backend inicia sin errores de PostgreSQL ni Flyway.

**Resultado:** con código + credenciales de demostración + respaldo de PostgreSQL + requisitos instalados, otra persona podrá reproducir el prototipo en su computadora. Una publicación real en Internet requeriría configuración y medidas de seguridad adicionales.

**Seguridad:** no publique la carpeta del proyecto con credenciales reales, el respaldo con datos personales ni los archivos `.env`/`.env.properties` en repositorios públicos. Si el proyecto ya fue compartido con secretos, cambie esas claves. Prepare una versión de demostración sin claves privadas antes de compartirla fuera del equipo.
