import Link from 'next/link';

export default function HomePage(): JSX.Element {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="text-center max-w-2xl">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-light rounded-2xl mb-6">
          <svg
            className="w-8 h-8 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </div>

        <h1 className="text-4xl font-bold text-text-primary mb-4">GymSync AI</h1>
        <p className="text-xl text-text-secondary mb-8">
          Intelligent gym management platform — workout planning, nutrition, progress tracking, and
          AI-driven retention.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
          >
            Owner Dashboard
          </Link>
          <Link
            href="/trainer"
            className="px-6 py-3 bg-primary-light text-primary rounded-lg font-medium hover:bg-blue-100 transition-colors"
          >
            Trainer Portal
          </Link>
        </div>
      </div>
    </main>
  );
}
