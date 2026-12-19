import { useRef, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useFormSubmit } from "./useFormSubmit.js";
import { FormError, Honeypot } from "./Fields.jsx";
import { WhatsAppIcon } from "../../lib/icons.jsx";
import { site } from "../../data/site.js";
import { applyCopy } from "../../data/training.js";

// Red and black focus styles for this page (overrides the green in .field).
const fieldCls = "field min-h-12 focus:border-ink-950 focus:ring-brand-100";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Accepts international numbers such as +254 712 345 678, 254712345678
 * or 00447700900123. Rejects local numbers that start with 0, because
 * those are missing the country code.
 */
function phoneError(raw) {
  const value = raw.trim();
  if (!value) return "Please enter your WhatsApp number.";
  if (/[^\d\s()+.-]/.test(value)) return "Please use numbers only, like +254 712 345 678.";
  const digits = value.replace(/\D/g, "");
  const international = value.startsWith("+") ? digits : digits.replace(/^00/, "");
  if (!value.startsWith("+") && !digits.startsWith("00") && digits.startsWith("0"))
    return "Please add your country code at the start, like +254 712 345 678.";
  if (international.length < 8 || international.length > 15 || international.startsWith("0"))
    return "That number does not look right. Please check it and include your country code, like +254 712 345 678.";
  return "";
}

function validate(data) {
  const errors = {};
  if (!String(data.get("name") || "").trim()) errors.name = "Please enter your full name.";
  const email = String(data.get("email") || "").trim();
  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_RE.test(email)) errors.email = "That email does not look right. Please check it, like name@example.com.";
  const phone = phoneError(String(data.get("whatsapp") || ""));
  if (phone) errors.whatsapp = phone;
  if (!String(data.get("country") || "").trim()) errors.country = "Please tell us which country you live in.";
  if (!data.get("laptop")) errors.laptop = "Please choose Yes or No.";
  return errors;
}

function ErrorText({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-brand-700">
      {error}
    </p>
  );
}

function TextField({ label, name, error, required, hint, ...rest }) {
  const id = `t-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="text-brand-600"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${fieldCls} ${error ? "border-brand-600" : ""}`}
        {...rest}
      />
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      <ErrorText id={`${id}-error`} error={error} />
    </div>
  );
}

function Choice({ legend, name, options, error, required }) {
  const id = `t-${name}`;
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined} aria-invalid={error ? true : undefined}>
      <legend className="field-label">
        {legend}
        {required && <span className="text-brand-600"> *</span>}
      </legend>
      <div className="mt-1 flex flex-wrap gap-3">
        {options.map((opt, i) => (
          <label
            key={opt}
            className={`flex min-h-12 min-w-28 cursor-pointer items-center gap-3 rounded-lg border bg-white px-4 py-2.5 text-ink-800 transition hover:border-ink-500 has-[:checked]:border-ink-950 has-[:checked]:bg-brand-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-100 ${
              error ? "border-brand-600" : "border-ink-300"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={opt}
              id={i === 0 ? id : undefined}
              className="size-4 accent-brand-600"
            />
            {opt}
          </label>
        ))}
      </div>
      <ErrorText id={`${id}-error`} error={error} />
    </fieldset>
  );
}

/** Application form for the VA Training (Formspree). */
export default function TrainingForm() {
  const { status, error, handleSubmit } = useFormSubmit(site.forms.training);
  const [errors, setErrors] = useState({});
  const successRef = useRef(null);

  function onSubmit(event) {
    if (status === "submitting") {
      event.preventDefault();
      return;
    }
    const form = event.currentTarget;
    const found = validate(new FormData(form));
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      event.preventDefault();
      form.querySelector(`#t-${first}`)?.focus();
      return;
    }
    handleSubmit(event).then(() => successRef.current?.focus());
  }

  // Clear a field's error as soon as the visitor changes it.
  function onChange(event) {
    const name = event.target.name;
    if (errors[name]) setErrors(({ [name]: _removed, ...rest }) => rest);
  }

  if (status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="flex flex-col items-center py-4 text-center outline-none"
      >
        <CheckCircle2 className="size-12 text-brand-500" aria-hidden="true" />
        <p className="mt-5 max-w-md font-display text-xl font-semibold text-ink-950">{applyCopy.success}</p>
        <a
          href={applyCopy.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-brand-500 px-7 py-3.5 font-semibold text-white transition hover:bg-brand-600 sm:w-auto"
        >
          <WhatsAppIcon className="size-5" />
          {applyCopy.whatsappLabel}
        </a>
        <p className="mt-4 text-sm text-ink-600">{applyCopy.whatsappNote}</p>
      </div>
    );
  }

  const sending = status === "submitting";

  return (
    <form onSubmit={onSubmit} onChange={onChange} noValidate className="space-y-6">
      <input type="hidden" name="_subject" value="New VA Training application (Cohort 1)" />
      <Honeypot />
      <TextField label="Full name" name="name" required autoComplete="name" error={errors.name} />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          required
          autoComplete="email"
          error={errors.email}
        />
        <TextField
          label="WhatsApp number with country code"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          placeholder="+254 712 345 678"
          error={errors.whatsapp}
        />
      </div>
      <TextField label="Country" name="country" required autoComplete="country-name" error={errors.country} />
      <Choice legend="Do you have a laptop?" name="laptop" options={["Yes", "No"]} required error={errors.laptop} />
      <div>
        <label htmlFor="t-experience" className="field-label">
          Experience level
        </label>
        <select id="t-experience" name="experience" defaultValue="" className={fieldCls}>
          <option value="" disabled>
            Choose one
          </option>
          {applyCopy.experienceOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      <TextField label="Why do you want to become a VA?" name="why" maxLength={300} />
      <Choice legend="Do you want the optional $10 certificate?" name="certificate" options={applyCopy.certificateOptions} />

      {Object.keys(errors).length > 0 && (
        <p className="text-sm font-medium text-brand-700" aria-live="polite">
          Please fix the highlighted fields above.
        </p>
      )}
      <FormError status={status} error={error} />

      <button
        type="submit"
        disabled={sending}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {sending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Sending...
          </>
        ) : (
          applyCopy.submit
        )}
      </button>
    </form>
  );
}
