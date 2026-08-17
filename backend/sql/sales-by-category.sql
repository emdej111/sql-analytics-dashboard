-- Revenue per product category, highest first.
-- Endpoint: GET /api/sales-by-category
--
-- Parameters (NULL means "no filter"):
--   start_date    inclusive lower bound on order_date
--   end_date      inclusive upper bound on order_date
--   territory_id  only orders from this sales territory
--
-- Complements top-products.sql: bikes dominate that ranking because of their
-- price, while this query shows how the whole product mix contributes.

SELECT
    p.category,
    SUM(od.quantity * od.unit_price * (1 - od.unit_price_discount)) AS total_sales
FROM products AS p
-- Category lives on the product and the date on the order; order_details is
-- the bridge between them and holds the amounts.
JOIN order_details AS od ON od.product_id = p.id
JOIN orders AS o ON o.id = od.order_id
WHERE (:start_date IS NULL OR o.order_date >= :start_date)
  AND (:end_date IS NULL OR o.order_date <= :end_date)
  AND (:territory_id IS NULL OR o.territory_id = :territory_id)
GROUP BY p.category
ORDER BY total_sales DESC;
