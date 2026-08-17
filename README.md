# SQL Analytics Dashboard

A full-stack analytics dashboard that visualizes sales data from a PostgreSQL database — KPIs, sales trends, top products, and territory/category breakdowns, all filterable by date range and sales territory.

**🔗 Live demo:** https://sql-analytics-dashboard.emdej111.workers.dev
**⚙️ Live API:** https://sql-analytics-dashboard-cdl6.onrender.com/docs

The free backend instance goes to sleep after about fifteen minutes of inactivity, so the first load can take up to a minute.

[![Backend Tests](https://github.com/emdej111/sql-analytics-dashboard/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/emdej111/sql-analytics-dashboard/actions/workflows/backend-tests.yml)
[![Frontend CI](https://github.com/emdej111/sql-analytics-dashboard/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/emdej111/sql-analytics-dashboard/actions/workflows/frontend-ci.yml)

## Screenshots

**No filters set:** the KPI cards and charts cover the full dataset, from December 2024 to December 2026. All ten sales territories are listed, led by Northeast, and Bikes bring in most of the revenue. The top products table is further down the page, outside both shots.

<img src="screenshots/overview.png" width="800" alt="Dashboard without filters: KPI cards showing $5.7M total sales, 2K orders, $2.9K average order value and 300 customers with orders, an empty filter bar, and charts of sales over time, sales by territory with ten bars, and revenue by category">

**Filtered to France, 27 July to 27 December 2026:** the same view with a date range and a territory selected. Both filters apply to the whole page: total sales drop from $5.7M to $130.3K, the time axis shortens to six months, France is the only territory left, and revenue by category shrinks to match.

<img src="screenshots/filtered.png" width="800" alt="Dashboard filtered to France, 27 July to 27 December 2026: KPI cards showing $130.3K total sales, 46 orders, $2.8K average order value and 22 customers with orders, above charts of sales from July to December, a single France bar, and revenue by category led by Bikes at just over $100K">

## Problem

Business questions like "how's revenue trending this quarter" or "which products are carrying the business" usually have an answer sitting in a relational database — but getting to it means writing SQL, or waiting on whoever can. That doesn't scale as a way for a team to check in on the numbers, and it puts a technical bottleneck in front of a question that should be self-serve.

## Solution

A dashboard that sits directly on top of the database and exposes the common questions as interactive views: current totals, trend over time, top performers, and category/regional breakdowns, all scoped by the same date-range and territory filters. The backend does the aggregation in plain SQL (one commented query per endpoint in [`backend/sql/`](backend/sql), not application-side loops), so the numbers stay fast and correct as the dataset grows; the frontend turns them into charts a non-technical stakeholder can explore without asking anyone for a query.

## Features

- **KPI summary** — total sales, total orders, average order value, and customers with orders, all scoped by the filters and shown as the first thing on the page
- **Sales-over-time** area chart, aggregated by month, with months without sales shown as zero
- **Sales by territory**, with a bar/pie toggle
- **Revenue by category**, surfacing the full product mix (not just the highest-revenue category)
- **Top 10 products by revenue**, with units sold, as a table
- **Date range and territory filters** that scope every chart and KPI at once
- **Graceful loading and empty states** — skeletons on first load; a filter change keeps the previous chart visible at reduced opacity instead of flashing back to a blank state; a friendly message when a filter combination has no matching data
- **Responsive layout**, from a single-column phone view up to a multi-column desktop layout
- **Automated backend test suite** (pytest) covering all API endpoints, including edge cases, date-range filtering, and territory filtering
- **CI pipeline** (GitHub Actions) that runs the backend test suite and frontend build/lint checks on pushes to `main` and on pull requests targeting it
- **Seed script** that generates a realistic sample dataset (10 sales territories, ~120 products across 4 categories, 300 customers, 2,000 orders with line items) inspired by the shape of Microsoft's [AdventureWorks](https://learn.microsoft.com/en-us/sql/samples/adventureworks-install-configure) sample database — useful for anyone cloning this repo without access to a real production dataset

## Tech stack

| Layer                  | Technology                                                                  |
| ----------------------- | ----------------------------------------------------------------------------- |
| Backend framework       | [FastAPI](https://fastapi.tiangolo.com/)                                    |
| Analytics queries       | Plain SQL files in [`backend/sql/`](backend/sql)                            |
| ORM (schema, seeding)   | [SQLAlchemy](https://www.sqlalchemy.org/)                                   |
| Database                | [PostgreSQL](https://www.postgresql.org/)                                   |
| Backend language        | Python                                                                       |
| Testing                 | [pytest](https://pytest.org/)                                               |
| CI/CD                   | [GitHub Actions](https://github.com/features/actions)                       |
| Backend hosting         | [Render](https://render.com/)                                               |
| Database hosting        | [Neon](https://neon.com/) (Frankfurt region)                                |
| Frontend framework      | [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) |
| Build tool              | [Vite](https://vite.dev/)                                                   |
| Charts                  | [Recharts](https://recharts.org/)                                           |
| Styling                 | [Tailwind CSS](https://tailwindcss.com/)                                    |
| Frontend hosting        | [Cloudflare Workers](https://workers.cloudflare.com/)                       |
| Sample data generation  | [Faker](https://faker.readthedocs.io/)                                      |

## Getting started

### 1. Database

Install PostgreSQL locally, then create the database:

```bash
createdb sales_analytics
```

### 2. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set your PostgreSQL user and password in DATABASE_URL
python3 seed.py        # creates tables and loads sample data
uvicorn main:app --reload
```

The API is now available at `http://localhost:8000` — try `http://localhost:8000/docs` for the interactive API documentation.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # adjust VITE_API_BASE_URL if needed
npm run dev
```

The dashboard is now available at `http://localhost:5173`.

### 4. Running tests

```bash
cd backend
source venv/bin/activate
pytest
```

The tests drop and recreate a separate `_test` database, so they refuse to run unless `DATABASE_URL` points to a local PostgreSQL server.

## Deployment

The backend is deployed on [Render](https://render.com/), with the database on [Neon](https://neon.com/) (Frankfurt region):

1. Create a new Neon project and copy its PostgreSQL connection string.
2. Create a new Render **Web Service** from this repo, with `pip install -r requirements.txt` as the build command and `uvicorn main:app --host 0.0.0.0 --port $PORT` as the start command.
3. Set a `DATABASE_URL` environment variable on the Render service to the Neon connection string. `database.py` reads it from the environment, so no code changes are needed. (It also normalizes a legacy `postgres://` scheme to `postgresql://`, in case a provider hands that out.)
4. Set an `ALLOWED_ORIGINS` environment variable to a comma-separated list of the frontend origins allowed to call the API, e.g. `http://localhost:5173,https://your-frontend.workers.dev`.
5. Seed the database once, from your own machine, with the backend virtual environment active: `DATABASE_URL="<Neon connection string>" python backend/seed.py`. The script is idempotent — it checks for existing orders and skips seeding if the database is already populated.

The frontend is deployed on [Cloudflare Workers](https://workers.cloudflare.com/) as a static site:

```bash
cd frontend
npx wrangler login      # one-time authentication
npm run deploy           # builds and deploys in one step
```

`VITE_API_BASE_URL` is set via `.env.production` and gets baked into the build at deploy time.

## Project structure

```
sql-analytics-dashboard/
├── .github/
│   └── workflows/       CI pipelines for backend tests and frontend build/lint
├── backend/
│   ├── main.py           FastAPI app + /api endpoints
│   ├── models.py          SQLAlchemy models (Order, OrderDetail, Product, Customer, SalesTerritory)
│   ├── schemas.py         Pydantic response models
│   ├── database.py        Engine/session setup
│   ├── sql/               Analytics queries, one .sql file per endpoint
│   ├── seed.py             Generates and loads sample data
│   ├── tests/               pytest test suite
│   └── requirements.txt
├── frontend/
│   ├── wrangler.jsonc      Cloudflare Workers deployment config
│   └── src/
│       ├── api/             Typed API client
│       ├── components/      Dashboard, filters, KPI cards, charts, table
│       ├── lib/              Formatting and request retry helpers
│       └── types/            Shared frontend types
└── screenshots/
```

## A note on the data

This project uses **synthetic sample data**, generated by the `seed.py` script using the [Faker](https://faker.readthedocs.io/) library. The schema and data shape are inspired by Microsoft's AdventureWorks sample database, but the actual rows (products, customers, orders) are randomly generated, not sourced from a real AdventureWorks dataset. This keeps the project fully self-contained — anyone can clone the repo and have a working dashboard with realistic-looking data in minutes, without needing access to a licensed or pre-populated database.

One deliberate design note: because the average bike costs about 16x as much as the average component, 24x as much as clothing, and 60x as much as an accessory, a strict "top products by revenue" ranking is naturally dominated by bikes even though they're a minority of the catalog (18 of 118 products). Rather than hide or "fix" this, the dashboard surfaces it honestly — the Top Products table includes a caption explaining the ranking, and a separate **Revenue by category** chart shows the fuller picture across all four categories.

## Author

**Monika Jurak**

[GitHub](https://github.com/emdej111) · [LinkedIn](https://www.linkedin.com/in/monika-j-265563398)

