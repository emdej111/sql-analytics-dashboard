-- Revenue per sales territory, highest first.
-- Endpoint: GET /api/sales-by-territory
--
-- Parameters (NULL means "no filter"):
--   start_date    inclusive lower bound on order_date
--   end_date      inclusive upper bound on order_date
--   territory_id  only orders from this sales territory
--
-- Inner joins mean that a territory with no sales in the period is left out.

SELECT
    t.id AS territory_id,
    t.name AS territory_name,
    SUM(od.quantity * od.unit_price * (1 - od.unit_price_discount)) AS total_sales
FROM sales_territories AS t
-- The territory comes from the order itself, not from the customer's current
-- territory, so past sales stay put if a customer moves.
JOIN orders AS o ON o.territory_id = t.id
JOIN order_details AS od ON od.order_id = o.id
WHERE (:start_date IS NULL OR o.order_date >= :start_date)
  AND (:end_date IS NULL OR o.order_date <= :end_date)
  AND (:territory_id IS NULL OR o.territory_id = :territory_id)
GROUP BY t.id, t.name
ORDER BY total_sales DESC;
