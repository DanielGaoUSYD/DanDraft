'use client';

import { ChangeEvent, FormEvent, useState } from 'react';

type FormValues = {
  title: string;
  organizationName: string;
  contactName: string;
  contactEmail: string;
  description: string;
  expectedBudget: string;
  timeline: string;
  additionalNotes: string;
};

const initialValues: FormValues = {
  title: '',
  organizationName: '',
  contactName: '',
  contactEmail: '',
  description: '',
  expectedBudget: '',
  timeline: '',
  additionalNotes: '',
};

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api';

export function PublicFacingPageForm() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch(`${apiBaseUrl}/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { message?: string | string[] }
          | null;
        const message = Array.isArray(payload?.message)
          ? payload.message.join(', ')
          : payload?.message;

        throw new Error(message ?? 'Unable to submit your proposal right now.');
      }

      setValues(initialValues);
      setSuccessMessage(
        'Your project proposal has been submitted and is now waiting for admin review.',
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to submit your proposal right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="rounded-2xl border border-[#c9def5] bg-[#edf5fd] px-4 py-4 text-sm text-[#16385d] sm:px-5">
        <p className="font-semibold">Before you submit</p>
        <p className="mt-1 leading-6 text-[#30557d]">
          Please include enough detail for our team to understand the purpose,
          scope, and expected timeline of your proposal. Fields marked with
          <span className="font-semibold"> *</span> are required.
        </p>
      </div>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-[#f6faff] p-5">
        <SectionHeading
          eyebrow="Project overview"
          title="Describe the proposal"
          description="Start with the core information about the idea you want us to review."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Project title"
            name="title"
            value={values.title}
            onChange={handleChange}
            required
          />
          <Field
            label="Organisation or individual"
            name="organizationName"
            value={values.organizationName}
            onChange={handleChange}
          />
          <Field
            label="Expected budget"
            name="expectedBudget"
            value={values.expectedBudget}
            onChange={handleChange}
          />
          <Field
            label="Preferred timeline"
            name="timeline"
            value={values.timeline}
            onChange={handleChange}
          />
        </div>

        <TextAreaField
          label="Project description"
          name="description"
          value={values.description}
          onChange={handleChange}
          required
        />
      </section>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionHeading
          eyebrow="Contact details"
          title="Tell us who we should contact"
          description="We use these details only to follow up on your proposal after the review."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Contact name"
            name="contactName"
            value={values.contactName}
            onChange={handleChange}
            required
          />
          <Field
            label="Contact email"
            name="contactEmail"
            type="email"
            value={values.contactEmail}
            onChange={handleChange}
            required
          />
        </div>

        <TextAreaField
          label="Additional notes"
          name="additionalNotes"
          value={values.additionalNotes}
          onChange={handleChange}
        />
      </section>

      <div className="space-y-4">
        {errorMessage ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            <p className="font-semibold">We could not submit your proposal</p>
            <p className="mt-1 leading-6">{errorMessage}</p>
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
            <p className="font-semibold">Proposal submitted successfully</p>
            <p className="mt-1 leading-6">{successMessage}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-slate-200 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-slate-500">
            We will contact you after the proposal has been reviewed.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-xl bg-[#4A90D9] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#4A90D9]/25 transition hover:bg-[#3A7BC8] disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isSubmitting ? 'Submitting...' : 'Submit proposal'}
          </button>
        </div>
      </div>
    </form>
  );
}

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description: string;
};

function SectionHeading({
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2d6aa8]">
        {eyebrow}
      </p>
      <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

type FieldProps = {
  label: string;
  name: keyof FormValues;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  type?: string;
  value: string;
};

function Field({
  label,
  name,
  onChange,
  required = false,
  type = 'text',
  value,
}: FieldProps) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-1 text-sm font-medium text-slate-700">
        {label}
        {required ? <span className="text-[#2d6aa8]">*</span> : null}
      </span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#4A90D9] focus:ring-4 focus:ring-[#4A90D9]/15"
      />
    </label>
  );
}

type TextAreaFieldProps = {
  label: string;
  name: keyof FormValues;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  required?: boolean;
  value: string;
};

function TextAreaField({
  label,
  name,
  onChange,
  required = false,
  value,
}: TextAreaFieldProps) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-1 text-sm font-medium text-slate-700">
        {label}
        {required ? <span className="text-[#2d6aa8]">*</span> : null}
      </span>
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        rows={required ? 6 : 4}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#4A90D9] focus:ring-4 focus:ring-[#4A90D9]/15"
      />
    </label>
  );
}
