import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { BadgeCheck, Ban, LoaderCircle, Search, SearchX } from "lucide-react";
import Seo from "../components/Seo.jsx";
import { Container } from "../components/ui/Section.jsx";
import { pageMeta } from "../lib/seo.js";
import { site } from "../data/site.js";

const ID_RE = /^VH-\d{4}-\d{4,}$/;
const clean = (v) => String(v || "").trim().toUpperCase().replace(/\s+/g, "");

function Row({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-ink-200 py-4 last:border-b-0 sm:flex-row sm:gap-6">
      <dt className="w-40 shrink-0 text-sm font-medium text-ink-500">{label}</dt>
      <dd className="font-semibold text-ink-950">{value}</dd>
    </div>
  );
}

function Result({ id }) {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let active = true;
    setState({ loading: true });
    fetch(`/api/verify?id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("unavailable"))))
      .then((data) => active && setState({ data }))
      .catch(() => active && setState({ error: true }));
    return () => {
      active = false;
    };
  }, [id]);

  if (state.loading) {
    return (
      <p className="flex items-center justify-center gap-2 py-10 text-ink-600" role="status">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Checking {id}...
      </p>
    );
  }
  if (state.error) {
    return (
      <div className="rounded-2xl border border-ink-200 bg-white p-8 text-center" role="alert">
        <p className="font-semibold text-ink-950">We could not check this certificate right now.</p>
        <p className="mt-2 text-ink-600">Please try again in a few minutes, or email {site.email}.</p>
      </div>
    );
  }

  const c = state.data;
  if (!c.found) {
    return (
      <div className="rounded-2xl border border-ink-200 bg-white p-8 text-center" role="status">
        <SearchX className="mx-auto size-12 text-ink-400" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-bold">No certificate found</h2>
        <p className="mx-auto mt-2 max-w-md text-ink-600">
          There is no Virtually Handled Co. certificate with the ID <strong className="text-ink-950">{id}</strong>. Check
          the ID on the certificate and try again, or email {site.email} if you think this is a mistake.
        </p>
      </div>
    );
  }

  const revoked = c.status === "revoked";
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white" role="status">
      <div className={`flex items-center gap-4 p-6 sm:p-8 ${revoked ? "bg-ink-100" : "bg-ink-950"}`}>
        {revoked ? (
          <Ban className="size-11 shrink-0 text-ink-700" aria-hidden="true" />
        ) : (
          <BadgeCheck className="size-11 shrink-0 text-brand-300" aria-hidden="true" />
        )}
        <div>
          <h2 className={`text-2xl font-bold ${revoked ? "text-ink-950" : "text-white"}`}>
            {revoked ? "This certificate has been revoked" : "Valid certificate"}
          </h2>
          <p className={`mt-1 ${revoked ? "text-ink-700" : "text-ink-200"}`}>
            {revoked
              ? "It is no longer valid and should not be accepted."
              : "This certificate was issued by Virtually Handled Co."}
          </p>
        </div>
      </div>
      <dl className="px-6 py-2 sm:px-8">
        <Row label="Name" value={c.fullName} />
        <Row label="Course" value={c.course} />
        <Row label="Cohort" value={c.cohort} />
        <Row label="Completed on" value={c.completedOnText} />
        <Row label="Certificate ID" value={c.id} />
      </dl>
    </div>
  );
}

export default function Verify() {
  const params = useParams();
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const id = clean(params.id || query.get("id"));
  const [value, setValue] = useState(id);
  const [error, setError] = useState("");

  useEffect(() => setValue(id), [id]);

  function onSubmit(e) {
    e.preventDefault();
    const next = clean(value);
    if (!ID_RE.test(next)) {
      setError("Certificate IDs look like VH-2027-0014. Please check and try again.");
      return;
    }
    setError("");
    navigate(`/verify/${next}`);
  }

  const meta = id
    ? { title: `Verify certificate ${id}`, description: "Check a Virtually Handled Co. VA Training certificate.", path: `/verify/${id}`, noindex: true }
    : pageMeta("verify");

  return (
    <>
      <Seo {...meta} />
      <header className="bg-ink-950 pt-32 pb-14 sm:pt-40 sm:pb-20">
        <Container>
          <div className="max-w-2xl">
            <p className="eyebrow text-brand-300">Certificate check</p>
            <h1 className="mt-5 text-4xl font-extrabold text-white sm:text-5xl">Verify a certificate</h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-200">
              Check that a Virtually Handled Co. certificate is genuine. Enter the certificate ID printed on it, for
              example VH-2027-0014.
            </p>
            <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row" noValidate>
              <label htmlFor="cert-id" className="sr-only">
                Certificate ID
              </label>
              <input
                id="cert-id"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="VH-2027-0014"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "cert-id-error" : undefined}
                className="min-h-12 w-full rounded-full border border-white/20 bg-white px-5 text-lg text-ink-950 uppercase placeholder:normal-case placeholder:text-ink-400 focus:ring-4 focus:ring-brand-500/40 focus:outline-none sm:max-w-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-500 px-7 font-semibold text-white transition hover:bg-brand-600"
              >
                <Search className="size-4" aria-hidden="true" /> Verify
              </button>
            </form>
            {error && (
              <p id="cert-id-error" className="mt-3 text-sm font-medium text-brand-300">
                {error}
              </p>
            )}
          </div>
        </Container>
      </header>

      <section className="bg-paper py-14 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl">
            {id ? (
              ID_RE.test(id) ? (
                <Result id={id} />
              ) : (
                <p className="text-center text-ink-600">
                  &ldquo;{id}&rdquo; is not a certificate ID. They look like VH-2027-0014.
                </p>
              )
            ) : (
              <p className="text-center text-ink-600">
                The certificate ID is printed at the bottom right of every certificate, next to the QR code. Scanning
                the QR code brings you straight to the result.
              </p>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
