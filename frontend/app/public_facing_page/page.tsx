import Link from 'next/link';
import { PublicFacingPageForm } from './public-facing-page-form';

export default function PublicFacingPage() {
  return (
    <main className="min-h-screen bg-[#0f1e35] px-6 py-10 text-white lg:px-8 lg:py-14">
      <div className="mx-auto w-full max-w-7xl">
        <Link
          href="/"
          className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          Back to home
        </Link>

        <div className="mt-8 flex flex-col gap-8 lg:mt-10 lg:flex-row lg:items-start">
          <section className="lg:w-[42%] lg:pt-8">
            <span className="inline-flex rounded-full border border-[#4A90D9]/40 bg-[#4A90D9]/12 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] text-[#9ec9f5]">
              Public Project Proposal
            </span>
            <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Share your project idea with our team in one simple submission.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
              Use this page to propose a project without creating an account
              first. Tell us what you want to build, who it supports, and how to
              reach you. We will review the proposal and contact suitable
              applicants with the next steps.
            </p>

            <div className="mt-8 rounded-3xl border border-white/10 bg-white/6 p-6 shadow-2xl backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#9ec9f5]">
                Why use this form
              </p>
              <div className="mt-4 grid gap-4 text-sm leading-7 text-slate-300 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#17304f] p-4">
                  Submit as a guest and share your idea before sponsor
                  registration.
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#17304f] p-4">
                  Your details are used only for proposal review and follow-up
                  communication.
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-3xl border border-[#4A90D9]/20 bg-[#142947] p-6 shadow-2xl">
              <h2 className="text-lg font-semibold text-white">
                What happens next
              </h2>
              <ol className="mt-5 space-y-4">
                {[
                  'Submit your proposal with your project goals, contact details, and timeline.',
                  'Our admin team reviews the proposal and checks whether it fits current priorities.',
                  'If approved, you may be invited to continue as a registered sponsor.',
                ].map((step, index) => (
                  <li key={step} className="flex gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#4A90D9] text-sm font-semibold text-white shadow-lg shadow-[#4A90D9]/25">
                      {index + 1}
                    </span>
                    <p className="pt-1 text-sm leading-7 text-slate-200">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="lg:w-[58%]">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#f8fbff] shadow-2xl shadow-black/20">
              <div className="border-b border-slate-200 bg-[#eef5fc] px-6 py-5 sm:px-8">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#2d6aa8]">
                  Proposal details
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                  Complete the project submission form
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Provide enough detail for our team to understand your idea,
                  expected scope, and how we can reach you after review.
                </p>
              </div>

              <div className="px-6 py-6 sm:px-8 sm:py-8">
                <PublicFacingPageForm />
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
