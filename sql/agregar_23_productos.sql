-- Ferretería Guillermo: alta idempotente de los 23 productos nuevos.
-- Ejecutar una sola vez sobre la base de datos de prueba revisada.
-- Las imágenes deben copiarse a frontend/public/images/products/ conservando exactamente sus nombres.
-- Se guardan las rutas con URL-encoding para espacios, tildes, ½, ¼ y #.
-- Stock inicial: 0 (no se inventa mercadería disponible). Stock mínimo: 5.
-- Seis artículos quedan INACTIVOS con precio 0 hasta completar su precio real.
BEGIN;
CREATE TEMP TABLE fg_product_import (name text, sku text, description text, category_name text, price numeric(12,2), image_url text, active boolean, tags text) ON COMMIT DROP;
INSERT INTO fg_product_import (name,sku,description,category_name,price,image_url,active,tags) VALUES
('Lija para madera #120 TRUPER 11612', 'FG-LIJA-MAD-TRU-11612', 'Lija abrasiva para lijado y preparación de superficies de madera. Grano #120.', 'Pinturas', 2.50, '/images/products/fg-lija-madera-120-truper.jpg', TRUE, 'lija, lijado, madera, grano 120, preparación de superficies, acabado'),
('Lija para madera #100 TRUPER 11611', 'FG-LIJA-MAD-TRU-11611', 'Lija abrasiva para lijado y preparación de superficies de madera. Grano #100.', 'Pinturas', 2.50, '/images/products/fg-lija-madera-100-truper.jpg', TRUE, 'lija, lijado, madera, grano 100, preparación de superficies, acabado'),
('Lija para madera #80 TRUPER 11610', 'FG-LIJA-MAD-TRU-11610', 'Lija abrasiva para lijado y preparación de superficies de madera. Grano #80.', 'Pinturas', 2.50, '/images/products/fg-lija-madera-80-truper.jpg', TRUE, 'lija, lijado, madera, grano 80, preparación de superficies, acabado'),
('Preservante para madera 1 Lt DERQUIN', 'FG-PRES-MAD-DER-1LT', 'Preservante para madera DERQUIN, presentación de 1 litro. Para tratamiento y mantenimiento de superficies de madera.', 'Pinturas', 10.00, '/images/products/fg-preservante-madera-1lt-derquin.png', TRUE, 'preservante, madera, protección de madera, mantenimiento, tratamiento, acabado'),
('Preservante para madera 1 GLN DERQUIN', 'FG-PRES-MAD-DER-1GLN', 'Preservante para madera DERQUIN, presentación de 1 galón. Para tratamiento y mantenimiento de superficies de madera.', 'Pinturas', 25.00, '/images/products/PRESERVANTE%20PARA%20MADERA%201GLN%20DERQUIN.png', TRUE, 'preservante, madera, protección de madera, mantenimiento, tratamiento, acabado'),
('Caño de jardín 1/2 CIMVAL', 'FG-CANO-JARD-CIM-12', 'Caño CIMVAL de 1/2 pulgada para uso en instalaciones de jardín y conducción de agua.', 'Plomería', 50.00, '/images/products/fg-cano-jardin-12-cimval.webp', TRUE, 'plomería, jardín, agua, caño, conexión, instalación de agua'),
('Pegamento tubo azul 1/2 GOLDENPLAST', 'FG-PEG-PVC-GPL-12', 'Adhesivo azul GOLDENPLAST para uniones de tuberías de PVC. Presentación indicada en el nombre del producto.', 'Plomería', 0.00, '/images/products/fg-pegamento-azul-12-goldenplast.png', FALSE, 'plomería, PVC, adhesivo, pegamento, unión de tuberías, instalación'),
('Pegamento tubo azul 1/2 con brocha GOLDENPLAST', 'FG-PEG-PVC-GPL-12-BR', 'Adhesivo azul GOLDENPLAST con brocha para uniones de tuberías de PVC. Presentación indicada en el nombre del producto.', 'Plomería', 0.00, '/images/products/fg-pegamento-azul-12-goldenplast-brocha.png', FALSE, 'plomería, PVC, adhesivo, pegamento, brocha, unión de tuberías, instalación'),
('Pegamento tubo azul 1/2 con brocha OATEY', 'FG-PEG-PVC-OAT-12-BR', 'Adhesivo azul OATEY con brocha para uniones de tuberías de PVC. Presentación indicada en el nombre del producto.', 'Plomería', 0.00, '/images/products/fg-pegamento-azul-12-oatey-brocha.webp', FALSE, 'plomería, PVC, adhesivo, pegamento, brocha, unión de tuberías, instalación'),
('Pegamento tubo azul 1/4 con brocha OATEY', 'FG-PEG-PVC-OAT-14-BR', 'Adhesivo azul OATEY con brocha para uniones de tuberías de PVC. Presentación indicada en el nombre del producto.', 'Plomería', 0.00, '/images/products/fg-pegamento-azul-14-oatey-brocha.webp', FALSE, 'plomería, PVC, adhesivo, pegamento, brocha, unión de tuberías, instalación'),
('Unión universal 3/4 con rosca PAVCO', 'FG-UNI-PVC-PAV-34-ROS', 'Unión universal PAVCO de 3/4 de pulgada con rosca para conexión de tuberías.', 'Plomería', 0.00, '/images/products/fg-union-universal-34-pavco-rosca.webp', FALSE, 'plomería, PVC, unión universal, conexión roscada, tuberías, accesorios'),
('Unión universal 1/2 sin rosca PAVCO', 'FG-UNI-PVC-PAV-12-SR', 'Unión universal PAVCO de 1/2 pulgada sin rosca para conexión de tuberías.', 'Plomería', 6.00, '/images/products/fg-union-universal-12-pavco-sin-rosca.webp', TRUE, 'plomería, PVC, unión universal, conexión sin rosca, tuberías, accesorios'),
('Unión universal 1/2 con rosca PAVCO', 'FG-UNI-PVC-PAV-12-CR', 'Unión universal PAVCO de 1/2 pulgada con rosca para conexión de tuberías.', 'Plomería', 6.00, '/images/products/fg-union-universal-12-pavco-rosca.webp', TRUE, 'plomería, PVC, unión universal, conexión roscada, tuberías, accesorios'),
('Tubo de abasto 3/4 x 1/2 x 40 cm', 'FG-TUB-ABA-34-12-40', 'Tubo de abasto de 40 cm con conexiones de 3/4 y 1/2 pulgada para abastecimiento de agua.', 'Plomería', 0.00, '/images/products/fg-tubo-abasto-34-12-40cm.webp', FALSE, 'plomería, tubo de abasto, abastecimiento de agua, conexión, grifería'),
('Tubo de abasto 1/2 x 1/2 x 40 cm TREBOL', 'FG-TUB-ABA-12-12-40-TRB', 'Tubo de abasto TREBOL de 40 cm con conexiones de 1/2 pulgada para abastecimiento de agua.', 'Plomería', 10.00, '/images/products/fg-tubo-abasto-12-12-40cm-trebol.jpg', TRUE, 'plomería, tubo de abasto, abastecimiento de agua, conexión, grifería'),
('Llave de paso 3/4 CIMVAL', 'FG-LLAVE-PAS-CIM-34', 'Llave de paso CIMVAL de 3/4 de pulgada para controlar el paso de agua en una instalación.', 'Plomería', 55.00, '/images/products/fg-llave-paso-34-cimval.webp', TRUE, 'plomería, llave de paso, válvula, agua, control de flujo, instalación'),
('Llave de paso 1/2 CIMVAL', 'FG-LLAVE-PAS-CIM-12', 'Llave de paso CIMVAL de 1/2 pulgada para controlar el paso de agua en una instalación.', 'Plomería', 40.00, '/images/products/fg-llave-paso-12-cimval.webp', TRUE, 'plomería, llave de paso, válvula, agua, control de flujo, instalación'),
('Tomacorriente aéreo trifásico industrial LEVITON', 'FG-TOMA-AEREO-LEV-3F', 'Tomacorriente aéreo industrial trifásico marca LEVITON.', 'Electricidad', 15.00, '/images/products/fg-tomacorriente-aereo-3f-leviton.webp', TRUE, 'electricidad, tomacorriente, trifásico, industrial, conexión eléctrica'),
('Enchufe trifásico industrial LEVITON', 'FG-ENCH-LEV-3F', 'Enchufe industrial trifásico marca LEVITON.', 'Electricidad', 15.00, '/images/products/fg-enchufe-trifasico-3f-leviton.webp', TRUE, 'electricidad, enchufe, trifásico, industrial, conexión eléctrica'),
('Caja rectangular PAVCO', 'FG-CAJA-RECT-PAV', 'Caja rectangular PAVCO para instalaciones eléctricas.', 'Electricidad', 2.50, '/images/products/CAJA%20RECTANGULAR%20PAVCO.webp', TRUE, 'electricidad, caja rectangular, instalación eléctrica, accesorios eléctricos'),
('Lija para fierro ABRACOL #180', 'FG-LIJA-FIE-ABR-180', 'Lija abrasiva ABRACOL para lijado y preparación de superficies metálicas. Grano #180.', 'Pinturas', 3.00, '/images/products/fg-lija-fierro-180-abracol.webp', TRUE, 'lija, fierro, metal, lijado, grano 180, preparación de superficies'),
('Lija para fierro ABRACOL #150', 'FG-LIJA-FIE-ABR-150', 'Lija abrasiva ABRACOL para lijado y preparación de superficies metálicas. Grano #150.', 'Pinturas', 3.00, '/images/products/fg-lija-fierro-150-abracol.webp', TRUE, 'lija, fierro, metal, lijado, grano 150, preparación de superficies'),
('Lija para fierro ABRACOL #120', 'FG-LIJA-FIE-ABR-120', 'Lija abrasiva ABRACOL para lijado y preparación de superficies metálicas. Grano #120.', 'Pinturas', 3.00, '/images/products/fg-lija-fierro-120-abracol.jpg', TRUE, 'lija, fierro, metal, lijado, grano 120, preparación de superficies');

INSERT INTO categories(name) VALUES ('Pinturas'), ('Plomería'), ('Electricidad') ON CONFLICT (name) DO NOTHING;

INSERT INTO products (name, sku, description, category_id, price, image_url, active)
SELECT d.name, d.sku, d.description, c.id, d.price, d.image_url, d.active
  FROM fg_product_import d JOIN categories c ON c.name = d.category_name
ON CONFLICT (sku) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category_id = EXCLUDED.category_id,
    image_url = EXCLUDED.image_url,
    price = CASE WHEN EXCLUDED.active THEN EXCLUDED.price ELSE products.price END,
    active = CASE WHEN EXCLUDED.active THEN TRUE ELSE products.active END;

-- Crea el registro de inventario solo si aún no existe; no modifica stock ya registrado.
INSERT INTO inventory (product_id, quantity, minimum_stock)
SELECT p.id, 0, 5 FROM products p JOIN fg_product_import d ON d.sku = p.sku
ON CONFLICT (product_id) DO NOTHING;

-- Etiquetas útiles para que el motor Groq pueda evaluar relaciones funcionales.
INSERT INTO product_ai_attributes (product_id, tags, updated_at)
SELECT p.id, d.tags, NOW() FROM products p JOIN fg_product_import d ON d.sku = p.sku
ON CONFLICT (product_id) DO UPDATE SET tags = EXCLUDED.tags, updated_at = NOW();

-- Verificación: deben aparecer 23 filas. 'PENDIENTE PRECIO' indica un artículo inactivo.
SELECT p.id, p.name, p.sku, p.price, p.active, i.quantity AS stock,
       CASE WHEN NOT p.active AND p.price = 0 THEN 'PENDIENTE PRECIO'
            WHEN NOT p.active THEN 'INACTIVO' ELSE 'ACTIVO' END AS estado
  FROM products p
  JOIN inventory i ON i.product_id = p.id
  JOIN fg_product_import d ON d.sku = p.sku
 ORDER BY p.id;
COMMIT;
