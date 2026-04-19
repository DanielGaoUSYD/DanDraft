export default function HomePage() {
  return (
    <main
      data-testid="app-root"
      className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900"
    >
      <div className="max-w-xl text-center px-6 py-10">
        <h1 className="text-3xl font-semibold mb-3">CAS frontend placeholder</h1>
        <p className="text-slate-600">
          This Next.js app is ready for migration. Replace the contents under
          <code className="px-1 py-0.5 bg-slate-200 rounded"> app/ </code>,
          <code className="px-1 py-0.5 bg-slate-200 rounded"> components/ </code>,
          and related folders with the real frontend.
        </p>
      </div>
    </main>
  );
}
