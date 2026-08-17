-- Revenue per week or month, oldest period first.
-- Endpoint: GET /api/sales-over-time
--
-- Parameters (NULL means "no filter", except for granularity):
--   granularity   'week' or 'month', required
--   start_date    inclusive lower bound on order_date
--   end_date      inclusive upper bound on order_date
--   territory_id  only orders from this sales territory
--
-- A period without sales is returned as 0, so the chart shows the gap instead of
-- drawing a line across it. If nothing at all matches, the result is empty.

WITH sales AS (
    SELECT
        -- DATE_TRUNC maps each date to the first day of its period: any day in
        -- February becomes February 1st, any day of a week becomes its Monday.
        DATE_TRUNC(:granularity, CAST(o.order_date AS timestamp)) AS period,
        SUM(od.quantity * od.unit_price * (1 - od.unit_price_discount)) AS total_sales
    FROM orders AS o
    JOIN order_details AS od ON od.order_id = o.id
    WHERE (:start_date IS NULL OR o.order_date >= :start_date)
      AND (:end_date IS NULL OR o.order_date <= :end_date)
      AND (:territory_id IS NULL OR o.territory_id = :territory_id)
    GROUP BY period
),

bounds AS (
    -- The selected range, cut to the dates the database has orders for: outside
    -- them a 0 would claim "no sales" where there is simply no data. All
    -- territories count here, so a quiet one still gets its zeros.
    -- GREATEST and LEAST ignore NULL, i.e. a date that isn't set.
    SELECT
        GREATEST(MIN(order_date), :start_date) AS first_day,
        LEAST(MAX(order_date), :end_date) AS last_day
    FROM orders
)

SELECT
    periods.period,
    COALESCE(sales.total_sales, 0) AS total_sales
FROM bounds
CROSS JOIN LATERAL GENERATE_SERIES(
    DATE_TRUNC(:granularity, CAST(bounds.first_day AS timestamp)),
    CAST(bounds.last_day AS timestamp),
    CAST('1 ' || :granularity AS interval)
) AS periods (period)
LEFT JOIN sales ON sales.period = periods.period
WHERE EXISTS (SELECT 1 FROM sales)
ORDER BY periods.period;
