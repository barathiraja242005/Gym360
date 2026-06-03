import { StatTile } from '@/components/ui/StatTile';

export default function DashboardPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <span className="text-white text-sm font-bold">G</span>
        </div>
        <h1 className="text-lg font-semibold text-text-primary">GymSync AI — Owner Dashboard</h1>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold text-text-primary mb-6">Overview</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatTile label="Active Members" value="—" trend={null} />
          <StatTile label="Monthly Revenue" value="—" trend={null} />
          <StatTile label="Retention Rate" value="—" trend={null} />
          <StatTile label="At-Risk Members" value="—" trend={null} highlight="danger" />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <p className="text-text-secondary text-sm">
            Connect to the backend API to load live data. See{' '}
            <code className="bg-gray-100 px-1 rounded text-xs">src/lib/api-client.ts</code> for
            setup.
          </p>
        </div>
      </main>
    </div>
  );
}
