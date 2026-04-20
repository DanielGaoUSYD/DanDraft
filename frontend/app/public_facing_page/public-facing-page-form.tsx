'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { guestSubmitProject, type DegreeType } from '@/lib/api/projects';
import { ApiError } from '@/lib/api/client';

// Fields are kept 1:1 with the backend GuestSubmitProjectDto: name /
// degreeType / background / objectives / successMeasures /
// contact{ name, email }. Legacy fields (organization, budget, timeline,
// additionalNotes, ...) have no column in the backend schema and are
// removed here so users can't fill in data that silently fails to persist.
type FormValues = {
  name: string;
  degreeType: DegreeType;
  contactName: string;
  contactEmail: string;
  background: string;
  objectives: string;
  successMeasures: string;
};

const initialValues: FormValues = {
  name: '',
  degreeType: 'POSTGRADUATE',
  contactName: '',
  contactEmail: '',
  background: '',
  objectives: '',
  successMeasures: '',
};

export function PublicFacingPageForm() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value } as FormValues));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await guestSubmitProject({
        name: values.name.trim(),
        degreeType: values.degreeType,
        background: values.background.trim(),
        objectives: values.objectives.trim(),
        successMeasures: values.successMeasures.trim(),
        contact: {
          name: values.contactName.trim() || undefined,
          email: values.contactEmail.trim(),
        },
      });

      setValues(initialValues);
      setSuccessMessage(
        'Your project proposal has been submitted and is now waiting for admin review. Once approved, we will email you a sponsor account so you can continue to maintain this project.',
      );
    } catch (error) {
      // class-validator errors arrive as string arrays; ApiError already
      // flattens them into a single human-readable message.
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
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
          scope, and expected outcomes. Fields marked with
          <span className="font-semibold"> *</span> are required.
        </p>
      </div>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-[#f6faff] p-5">
        <SectionHeading
          eyebrow="Project overview"
          title="Describe the proposal"
          description="Tell us what the project is and who it is for."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Project title"
            name="name"
            value={values.name}
            onChange={handleChange}
            required
          />
          <SelectField
            label="Degree type"
            name="degreeType"
            value={values.degreeType}
            onChange={handleChange}
            required
            options={[
              { value: 'UNDERGRADUATE', label: 'Undergraduate' },
              { value: 'POSTGRADUATE', label: 'Postgraduate' },
            ]}
          />
        </div>

        <TextAreaField
          label="Background"
          name="background"
          value={values.background}
          onChange={handleChange}
          required
        />
        <TextAreaField
          label="Objectives"
          name="objectives"
          value={values.objectives}
          onChange={handleChange}
          required
        />
        <TextAreaField
          label="Success measures"
          name="successMeasures"
          value={values.successMeasures}
          onChange={handleChange}
          required
        />
      </section>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionHeading
          eyebrow="Contact details"
          title="Tell us who we should contact"
          description="After review, we will email this address with the next steps, including a sponsor account if your proposal is approved."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Contact name"
            name="contactName"
            value={values.contactName}
            onChange={handleChange}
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
        rows={required ? 5 : 4}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#4A90D9] focus:ring-4 focus:ring-[#4A90D9]/15"
      />
    </label>
  );
}

type SelectFieldProps = {
  label: string;
  name: keyof FormValues;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  required?: boolean;
  value: string;
  options: { value: string; label: string }[];
};

function SelectField({
  label,
  name,
  onChange,
  required = false,
  value,
  options,
}: SelectFieldProps) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-1 text-sm font-medium text-slate-700">
        {label}
        {required ? <span className="text-[#2d6aa8]">*</span> : null}
      </span>
      <select
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#4A90D9] focus:ring-4 focus:ring-[#4A90D9]/15"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
