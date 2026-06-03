interface StatTileProps {
  label: string;
  value: string | number;
  trend: number | null;
  highlight?: 'success' | 'danger';
}

export function StatTile({ label, value, trend, highlight }: StatTileProps): JSX.Element {
  const valueColor =
    highlight === 'danger'
      ? 'text-danger'
      : highlight === 'success'
        ? 'text-success'
        : 'text-text-primary';

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm text-text-secondary mb-1">{label}</p>
      <p className={`text-3xl font-bold ${valueColor}`}>{value}</p>
      {trend !== null && (
        <p className={`text-xs mt-1 ${trend >= 0 ? 'text-success' : 'text-danger'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last month
        </p>
      )}
    </div>
  );
}
