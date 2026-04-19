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
      <div className="grid gap-6 md:grid-cols-2">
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

      <TextAreaField
        label="Additional notes"
        name="additionalNotes"
        value={values.additionalNotes}
        onChange={handleChange}
      />

      <div className="space-y-3">
        {errorMessage ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        ) : null}

        {successMessage ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSubmitting ? 'Submitting...' : 'Submit proposal'}
        </button>
      </div>
    </form>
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
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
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
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </span>
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        rows={required ? 6 : 4}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      />
    </label>
  );
}
