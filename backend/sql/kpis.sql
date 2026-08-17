-- Headline KPIs: total sales, number of orders, number of customers who ordered.
-- Endpoint: GET /api/kpis
--
-- Parameters (NULL means "no filter"):
--   start_date    inclusive lower bound on order_date
--   end_date      inclusive upper bound on order_date
--   territory_id  only orders from this sales territory
--
-- Always returns exactly one row, even when nothing matches the filter.
-- The average order value is total_sales / total_orders; the API derives it
-- from this row, where it also handles the "zero orders" case.

SELECT
    -- SUM over zero rows is NULL, not 0, hence the COALESCE.
    COALESCE(SUM(od.quantity * od.unit_price * (1 - od.unit_price_discount)), 0) AS total_sales,
    -- The join yields one row per order line, so an order with three lines
    -- appears three times. DISTINCT brings it back to one.
    COUNT(DISTINCT o.id) AS total_orders,
    -- Only customers with at least one matching order. Registered customers who
    -- never ordered don't count, whether or not a filter is set.
    COUNT(DISTINCT o.customer_id) AS total_customers
FROM orders AS o
JOIN order_details AS od ON od.order_id = o.id
WHERE (:start_date IS NULL OR o.order_date >= :start_date)
  AND (:end_date IS NULL OR o.order_date <= :end_date)
  AND (:territory_id IS NULL OR o.territory_id = :territory_id);
