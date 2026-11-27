-- V10: preparación del catálogo para la publicación inicial.
-- Stock solicitado para la demostración: 15 unidades por producto,
-- excepto una pintura en spray (FG-0004 / Pintura spray plomo), que queda en 0.
-- Cada ajuste se registra en stock_movements para no alterar el historial silenciosamente.

DO $$
DECLARE
    total_products INTEGER;
    spray_id BIGINT;
BEGIN
    SELECT COUNT(*) INTO total_products FROM products;

    -- Permite iniciar un entorno completamente vacío. Al restaurar el backup
    -- con los productos reales, su flyway_schema_history determinará si V10 debe correr.
    IF total_products = 0 THEN
        RAISE NOTICE 'V10: no hay productos todavía; se omite el ajuste de catálogo.';
        RETURN;
    END IF;

    SELECT id INTO spray_id
      FROM products
     WHERE sku = 'FG-0004'
       AND name ILIKE 'Pintura spray plomo%'
     LIMIT 1;

    IF spray_id IS NULL THEN
        RAISE EXCEPTION 'V10: no se encontró FG-0004 (Pintura spray plomo). No se modificó el stock.';
    END IF;

    IF EXISTS (
        SELECT 1
          FROM products p
          LEFT JOIN inventory i ON i.product_id = p.id
         WHERE i.product_id IS NULL
    ) THEN
        RAISE EXCEPTION 'V10: hay productos sin fila de inventario. Corrige el inventario antes de continuar.';
    END IF;

    -- Registrar diferencias antes de cambiar el stock. No crea movimientos de cantidad cero.
    INSERT INTO stock_movements(product_id, actor_id, type, quantity, reason, stock_before, stock_after)
    SELECT i.product_id,
           NULL,
           CASE WHEN target.target_quantity > i.quantity THEN 'IN' ELSE 'OUT' END,
           ABS(target.target_quantity - i.quantity),
           CASE
             WHEN target.target_quantity > i.quantity
               THEN 'V10: reabastecimiento inicial para publicación del catálogo'
             ELSE 'V10: ajuste de inventario para publicación del catálogo'
           END,
           i.quantity,
           target.target_quantity
      FROM inventory i
      JOIN products p ON p.id = i.product_id
      CROSS JOIN LATERAL (
          SELECT CASE WHEN p.id = spray_id THEN 0 ELSE 15 END AS target_quantity
      ) target
     WHERE i.quantity <> target.target_quantity;

    UPDATE inventory i
       SET quantity = CASE WHEN i.product_id = spray_id THEN 0 ELSE 15 END
      FROM products p
     WHERE p.id = i.product_id;
END $$;

-- Todos los productos quedan activos. El catálogo público filtrará los que tengan stock 0.
UPDATE products SET active = TRUE WHERE active = FALSE;

-- Precios de los registros que llegaron sin precio y corrección de un precio
-- que estaba por debajo de referencias actuales del mismo artículo.
-- Los productos marcados 1/2 se estiman como presentación de medio galón.
UPDATE products AS p
   SET price = v.price
  FROM (VALUES
      ('FG-PEG-PVC-GPL-12',       69.90::NUMERIC(12,2)), -- GoldenPlast 1/2 gal, estimación de venta
      ('FG-PEG-PVC-GPL-12-BR',    74.90::NUMERIC(12,2)), -- GoldenPlast 1/2 gal con brocha
      ('FG-PEG-PVC-OAT-12-BR',   159.90::NUMERIC(12,2)), -- Oatey 1/2 gal con brocha
      ('FG-PEG-PVC-OAT-14-BR',    59.90::NUMERIC(12,2)), -- Oatey 1/4 gal con brocha
      ('FG-UNI-PVC-PAV-34-ROS',    5.50::NUMERIC(12,2)), -- Unión universal Pavco 3/4 con rosca
      ('FG-TUB-ABA-34-12-40',     12.00::NUMERIC(12,2)), -- Tubo de abasto genérico 40 cm
      ('FG-TUB-ABA-12-12-40-TRB', 17.90::NUMERIC(12,2))  -- Trébol 1/2 x 1/2 x 40 cm
  ) AS v(sku, price)
 WHERE p.sku = v.sku;

-- Confirmar que todos los productos que estaban sin precio ya tienen un valor positivo.
DO $$
DECLARE
    total_products INTEGER;
    missing_prices INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_products FROM products;
    IF total_products = 0 THEN
        RAISE NOTICE 'V10: no hay productos; se omite la validación de precios.';
        RETURN;
    END IF;

    SELECT COUNT(*) INTO missing_prices
      FROM (VALUES
        ('FG-PEG-PVC-GPL-12'),
        ('FG-PEG-PVC-GPL-12-BR'),
        ('FG-PEG-PVC-OAT-12-BR'),
        ('FG-PEG-PVC-OAT-14-BR'),
        ('FG-UNI-PVC-PAV-34-ROS'),
        ('FG-TUB-ABA-34-12-40'),
        ('FG-TUB-ABA-12-12-40-TRB')
      ) AS expected(sku)
      LEFT JOIN products p ON p.sku = expected.sku
     WHERE p.id IS NULL OR p.price <= 0;

    IF missing_prices > 0 THEN
        RAISE EXCEPTION 'V10: falta un SKU esperado o quedó un producto con precio cero. Revisa los SKU del inventario.';
    END IF;
END $$;
