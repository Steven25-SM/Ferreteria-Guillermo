RESPALDO PRIVADO OBLIGATORIO PARA LA INSTALACION

Antes del primer inicio de Docker en una computadora nueva, copia el respaldo PostgreSQL definitivo a esta carpeta con este nombre exacto:

    ferreteria_guillermo.backup

Ruta final:

    restore/ferreteria_guillermo.backup

El respaldo no se incluye en GitHub ni en el paquete de actualización por contener datos de la base de datos. Cópialo de forma privada desde la computadora original.

El script de inicialización comprueba que el archivo exista y que incluya public.flyway_schema_history. Si falta o no es válido, detiene la inicialización en lugar de crear silenciosamente una base reducida con 23 productos.

La restauración se ejecuta solo cuando PostgreSQL inicializa un volumen nuevo/vacío. No borres volúmenes para forzar una restauración sin revisar primero su contenido.
