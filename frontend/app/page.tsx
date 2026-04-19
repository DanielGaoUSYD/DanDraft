import Link from 'next/link';

export default function HomePage() {
  return (
    <main
      data-testid="app-root"
      className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900"
    >
      <div className="max-w-xl text-center px-6 py-10">
        <h1 className="text-3xl font-semibold mb-3">CAS frontend placeholder</h1>
        <p className="text-slate-600">
          This landing page can later be replaced by the real login screen.
          For now, use the button below to open the public-facing proposal page.
        </p>
        <div className="mt-8">
          <Link
            href="/public_facing_page"
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Open public facing page
          </Link>
        </div>
      </div>
    </main>
  );
}
