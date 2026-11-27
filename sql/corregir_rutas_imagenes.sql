-- Ferretería Guillermo: corrige image_url de 7 productos cuyas rutas no coincidían con los archivos reales.
-- Solo toca la columna image_url (por SKU). No cambia nombre, precio, stock ni estado.
-- Se puede ejecutar varias veces sin problema.
BEGIN;

-- 1) Mayúsculas: el archivo se llama "1LT", el SQL decía "1Lt" (falla en servidores Linux).
UPDATE products SET image_url = '/images/products/PRESERVANTE%20PARA%20MADERA%201LT%20DERQUIN.png' WHERE sku = 'FG-PRES-MAD-DER-1LT';

-- 2) Extensión: el archivo es .jpg, el SQL decía .webp.
UPDATE products SET image_url = '/images/products/LIJA%20PARA%20FIERRO%20ABRACOL%20%23120.jpg' WHERE sku = 'FG-LIJA-FIE-ABR-120';

-- 3) Fracciones: los archivos usan ¹⁄₆₄, ¹⁄₃₂, ¹⁄₁₆ y ⅞ (no ½, ¼ ni ¾).
UPDATE products SET image_url = '/images/products/PEGAMENTO%20TUBO%20AZUL%20%C2%B9%E2%81%84%E2%82%86%E2%82%84%20GOLDENPLAST.png'             WHERE sku = 'FG-PEG-PVC-GPL-12';
UPDATE products SET image_url = '/images/products/PEGAMENTO%20TUBO%20AZUL%20%C2%B9%E2%81%84%E2%82%86%E2%82%84%20CON%20BROCHA%20GOLDENPLAST.png' WHERE sku = 'FG-PEG-PVC-GPL-12-BR';
-- Los dos OATEY se emparejaron por orden de tamaño (½ -> ¹⁄₁₆, ¼ -> ¹⁄₃₂). Confirmar cuál foto va con cuál producto.
UPDATE products SET image_url = '/images/products/PEGAMENTO%20TUBO%20AZUL%20%C2%B9%E2%81%84%E2%82%81%E2%82%86%20CON%20BROCHA%20OATEY.webp'    WHERE sku = 'FG-PEG-PVC-OAT-12-BR';
UPDATE products SET image_url = '/images/products/PEGAMENTO%20TUBO%20AZUL%20%C2%B9%E2%81%84%E2%82%83%E2%82%82%20CON%20BROCHA%20OATEY.webp'    WHERE sku = 'FG-PEG-PVC-OAT-14-BR';
UPDATE products SET image_url = '/images/products/Tubo%20de%20abasto%20%E2%85%9E%20x%20%C2%BD%20x%2040%20cm.jpg'                              WHERE sku = 'FG-TUB-ABA-34-12-40';

-- Verificación: deben salir 7 filas con la ruta nueva.
SELECT sku, name, active, image_url FROM products
 WHERE sku IN ('FG-PRES-MAD-DER-1LT','FG-LIJA-FIE-ABR-120','FG-PEG-PVC-GPL-12','FG-PEG-PVC-GPL-12-BR','FG-PEG-PVC-OAT-12-BR','FG-PEG-PVC-OAT-14-BR','FG-TUB-ABA-34-12-40')
 ORDER BY sku;
COMMIT;
