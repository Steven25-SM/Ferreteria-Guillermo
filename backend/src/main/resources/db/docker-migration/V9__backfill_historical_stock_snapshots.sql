-- V9: reconstruye snapshots históricos con el inventario actual y todos los movimientos posteriores.
-- La reconstrucción respeta la fecha efectiva de la venta (verificación web o venta local),
-- no la fecha de inserción tardía de movimientos migrados.
WITH movement_timeline AS (
    SELECT sm.id,
           sm.product_id,
           sm.type,
           sm.quantity,
           COALESCE(
               CASE WHEN sm.source_type = 'WEB_ORDER' THEN COALESCE(o.verified_at, o.created_at) END,
               CASE WHEN sm.source_type = 'LOCAL_SALE' THEN s.created_at END,
               sm.created_at
           ) AS effective_at
      FROM stock_movements sm
      LEFT JOIN orders o ON sm.source_type = 'WEB_ORDER' AND sm.source_id = o.id
      LEFT JOIN sales s ON sm.source_type = 'LOCAL_SALE' AND sm.source_id = s.id
), timeline_with_later_delta AS (
    SELECT movement.*,
           SUM(CASE WHEN movement.type = 'IN' THEN movement.quantity ELSE -movement.quantity END)
           OVER (PARTITION BY movement.product_id
                 ORDER BY movement.effective_at DESC, movement.id DESC
                 ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS later_net
      FROM movement_timeline movement
), reconstructed AS (
    SELECT timeline.id,
           inventory.quantity - COALESCE(timeline.later_net, 0) AS stock_after
      FROM timeline_with_later_delta timeline
      JOIN inventory ON inventory.product_id = timeline.product_id
)
UPDATE stock_movements sm
   SET stock_after = COALESCE(sm.stock_after, reconstructed.stock_after),
       stock_before = COALESCE(
           sm.stock_before,
           COALESCE(sm.stock_after, reconstructed.stock_after)
               + CASE WHEN sm.type = 'OUT' THEN sm.quantity ELSE -sm.quantity END
       )
  FROM reconstructed
 WHERE sm.id = reconstructed.id
   AND (sm.stock_before IS NULL OR sm.stock_after IS NULL);
