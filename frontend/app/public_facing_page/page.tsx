import Link from 'next/link';
import { PublicFacingPageForm } from './public-facing-page-form';

export default function PublicFacingPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12 text-slate-900">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 lg:flex-row">
        <section className="lg:w-2/5">
          <Link
            href="/"
            className="inline-flex items-center text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            Back to home
          </Link>

          <span className="mt-6 inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
            Public Project Proposal
          </span>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight">
            Submit your project proposal without creating an account.
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Tell us about your project, goals, and contact details. Our admin
            team will review the proposal and can invite approved applicants to
            register as sponsors.
          </p>

          <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">What happens next</h2>
            <ol className="space-y-3 text-sm leading-6 text-slate-600">
              <li>1. Submit your proposal through this public form.</li>
              <li>2. The proposal enters the admin review queue as pending.</li>
              <li>3. If approved, an admin can invite you to register as a sponsor.</li>
            </ol>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:w-3/5 lg:p-8">
          <PublicFacingPageForm />
        </section>
      </div>
    </main>
  );
}
