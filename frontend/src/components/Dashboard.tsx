import { useEffect, useState } from "react";
import { getKpis, getSalesByCategory, getSalesByTerritory, getSalesOverTime, getTopProducts } from "../api/client";
import type { CategorySales, DashboardFilters, KPIs, SalesOverTimePoint, TerritorySales, TopProduct } from "../api/types";
import { formatMonthLabel } from "../lib/format";
import { withRetry } from "../lib/retry";
import { CategoryChartCard } from "./CategoryChartCard";
import { FilterBar } from "./FilterBar";
import type { TerritoryStatus } from "./FilterBar";
import { BarChartIcon, DollarSignIcon, ShoppingCartIcon, TrendingUpIcon, UsersIcon } from "./icons";
import { KPICard } from "./KPICard";
import { LineChartCard } from "./LineChartCard";
import { ServerWakeNotice } from "./ServerWakeNotice";
import { TerritoryChartCard } from "./TerritoryChartCard";
import { TopProductsTable } from "./TopProductsTable";

const INITIAL_FILTERS: DashboardFilters = { startDate: null, endDate: null, territoryId: null };

export function Dashboard() {
  const [filters, setFilters] = useState<DashboardFilters>(INITIAL_FILTERS);

  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [salesOverTime, setSalesOverTime] = useState<SalesOverTimePoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [salesByTerritory, setSalesByTerritory] = useState<TerritorySales[]>([]);
  const [salesByCategory, setSalesByCategory] = useState<CategorySales[]>([]);
  const [territoryOptions, setTerritoryOptions] = useState<TerritorySales[]>([]);
  const [territoryStatus, setTerritoryStatus] = useState<TerritoryStatus>("loading");
  // Incremented by the "Try again" buttons to start a new round of attempts.
  const [loadRound, setLoadRound] = useState(0);
  const [territoryRound, setTerritoryRound] = useState(0);

  // Starts true so the first paint shows chart skeletons instead of a flash
  // of "no data" before the initial fetch effect has a chance to run.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Populates the territory dropdown from the unfiltered sales-by-territory
  // endpoint (there's no dedicated /api/territories endpoint yet). This means a
  // territory with zero all-time sales won't appear as a filter option.
  //
  // Kept apart from the main load below: this list ignores the filters, so it
  // only needs to load once.
  useEffect(() => {
    let cancelled = false;

    async function loadTerritories(): Promise<void> {
      setTerritoryStatus("loading");
      try {
        const territories = await withRetry(() => getSalesByTerritory(INITIAL_FILTERS), {
          label: "Loading territories",
          isCancelled: () => cancelled,
        });
        if (cancelled) return;
        setTerritoryOptions(territories);
        setTerritoryStatus("ready");
      } catch {
        // withRetry already logged the error; the filter bar shows it.
        if (!cancelled) setTerritoryStatus("error");
      }
    }

    void loadTerritories();

    return () => {
      cancelled = true;
    };
  }, [territoryRound]);

  useEffect(() => {
    let cancelled = false;

    // Drops results that belong to earlier filters, so a failed load can never
    // leave old numbers standing under the newly selected ones.
    function clearData(): void {
      setKpis(null);
      setSalesOverTime([]);
      setTopProducts([]);
      setSalesByTerritory([]);
      setSalesByCategory([]);
    }

    async function loadDashboard(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const [kpisResult, salesOverTimeResult, topProductsResult, salesByTerritoryResult, salesByCategoryResult] =
          await withRetry(
            () =>
              Promise.all([
                getKpis(filters),
                getSalesOverTime(filters),
                getTopProducts(filters),
                getSalesByTerritory(filters),
                getSalesByCategory(filters),
              ]),
            { label: "Loading dashboard data", isCancelled: () => cancelled, onAttemptFailed: clearData },
          );
        if (cancelled) return;
        setKpis(kpisResult);
        setSalesOverTime(salesOverTimeResult);
        setTopProducts(topProductsResult);
        setSalesByTerritory(salesByTerritoryResult);
        setSalesByCategory(salesByCategoryResult);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [filters, loadRound]);

  const failed = error !== null;

  // One click recovers the whole page when the territory list failed as well.
  const retryFailedLoads = () => {
    setLoadRound((round) => round + 1);
    if (territoryStatus === "error") setTerritoryRound((round) => round + 1);
  };

  return (
    <div className="min-h-svh bg-page">
      <header
        className="px-4 py-8 shadow-sm sm:px-6 sm:py-10 lg:px-8"
        style={{ background: "linear-gradient(120deg, #0b2545 0%, #12447f 55%, #0f7f58 130%)" }}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <BarChartIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-100/80">Sales analytics</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">SQL Analytics Dashboard</h1>
            <p className="mt-1 text-sm text-blue-100/80">
              KPIs, trends, and top performers across your sales territories.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            Couldn't load dashboard data: {error}{" "}
            <button type="button" onClick={retryFailedLoads} className="font-semibold underline">
              Try again
            </button>
          </div>
        )}

        {/* Nothing to show yet, so the backend may still be waking up. */}
        {loading && kpis === null && <ServerWakeNotice />}

        {/* Summary — the first thing visible, so the headline numbers land before any filtering. */}
        <section aria-labelledby="overview-heading">
          <h2 id="overview-heading" className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
            Overview
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
            <KPICard
              label="Total sales"
              value={kpis?.total_sales ?? null}
              format="currency"
              loading={loading}
              icon={<DollarSignIcon />}
              tone="blue"
            />
            <KPICard
              label="Total orders"
              value={kpis?.total_orders ?? null}
              loading={loading}
              icon={<ShoppingCartIcon />}
              tone="teal"
            />
            <KPICard
              label="Average order value"
              value={kpis?.average_order_value ?? null}
              format="currency"
              loading={loading}
              icon={<TrendingUpIcon />}
              tone="blue"
            />
            <KPICard
              label="Customers with orders"
              value={kpis?.total_customers ?? null}
              loading={loading}
              icon={<UsersIcon />}
              tone="teal"
            />
          </div>
        </section>

        <FilterBar
          startDate={filters.startDate}
          endDate={filters.endDate}
          territoryId={filters.territoryId}
          territories={territoryOptions.map((t) => ({ id: t.territory_id, name: t.territory_name }))}
          territoryStatus={territoryStatus}
          onRetryTerritories={() => setTerritoryRound((round) => round + 1)}
          onStartDateChange={(startDate) => setFilters((f) => ({ ...f, startDate }))}
          onEndDateChange={(endDate) => setFilters((f) => ({ ...f, endDate }))}
          onTerritoryChange={(territoryId) => setFilters((f) => ({ ...f, territoryId }))}
        />

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          <LineChartCard
            title="Sales over time"
            data={salesOverTime.map((point) => ({
              label: formatMonthLabel(point.period),
              value: point.total_sales,
            }))}
            loading={loading}
            failed={failed}
          />
          <TerritoryChartCard
            data={salesByTerritory.map((t) => ({ label: t.territory_name, value: t.total_sales }))}
            loading={loading}
            failed={failed}
          />
        </div>

        <CategoryChartCard
          data={salesByCategory.map((c) => ({ label: c.category, value: c.total_sales }))}
          loading={loading}
          failed={failed}
        />

        <TopProductsTable products={topProducts} loading={loading} failed={failed} />
      </main>
    </div>
  );
}
