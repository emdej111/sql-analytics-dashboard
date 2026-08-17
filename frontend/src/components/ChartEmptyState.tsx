interface ChartEmptyStateProps {
  failed?: boolean;
}

export function ChartEmptyState({ failed = false }: ChartEmptyStateProps) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-ink-muted">
      {failed ? "Couldn't load this data" : "No data for this range"}
    </div>
  );
}
