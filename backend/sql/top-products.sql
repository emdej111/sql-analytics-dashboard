-- Best-selling products, ranked by revenue (not by units sold).
-- Endpoint: GET /api/top-products
--
-- Parameters (NULL means "no filter", except for limit):
--   start_date    inclusive lower bound on order_date
--   end_date      inclusive upper bound on order_date
--   territory_id  only orders from this sales territory
--   limit         how many products to return, required
--
-- Inner joins mean that a product with no sales in the period is left out.

SELECT
    p.id AS product_id,
    p.name AS product_name,
    p.category,
    -- unit_price is the price at the time of sale, stored on the order line.
    -- products.list_price is today's price and would rewrite past revenue.
    SUM(od.quantity * od.unit_price * (1 - od.unit_price_discount)) AS total_revenue,
    SUM(od.quantity) AS units_sold
FROM products AS p
JOIN order_details AS od ON od.product_id = p.id
-- orders contributes no output column, it is joined only for its order_date.
JOIN orders AS o ON o.id = od.order_id
WHERE (:start_date IS NULL OR o.order_date >= :start_date)
  AND (:end_date IS NULL OR o.order_date <= :end_date)
  AND (:territory_id IS NULL OR o.territory_id = :territory_id)
-- Grouping by id keeps two products that share a name apart.
GROUP BY p.id, p.name, p.category
ORDER BY total_revenue DESC
LIMIT :limit;
