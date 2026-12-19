import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, LoaderCircle, LogOut, Mail, PenLine, RotateCcw, Search, ShieldOff } from "lucide-react";
import Seo from "../components/Seo.jsx";
import { Container } from "../components/ui/Section.jsx";
import { pageMeta } from "../lib/seo.js";

/**
 * Private admin page (/admin): approve passes, issue, correct, revoke
 * and resend certificates, and change the pass mark and cohort.
 * Everything here is checked again on the server (api/admin.js).
 */

async function api(op, body) {
  const res = await fetch(`/api/admin?op=${op}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { status: res.status });
  return data;
}

const fmtDate = (d) =>
  d
    ? new Date(String(d).length <= 10 ? `${d}T12:00:00Z` : d).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
const pct = (n) => `${Math.round(Number(n))}%`;

const btn =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50";
const btnRed = `${btn} bg-brand-500 text-white hover:bg-brand-600`;
const btnLine = `${btn} border border-ink-300 bg-white text-ink-950 hover:border-ink-950`;

function Login({ onDone }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("login", { password });
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm rounded-2xl border border-ink-200 bg-white p-8">
      <h2 className="text-2xl font-bold">Admin sign in</h2>
      <label htmlFor="admin-pw" className="field-label mt-6">
        Password
      </label>
      <input
        id="admin-pw"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="field min-h-12 focus:border-ink-950 focus:ring-brand-100"
        required
      />
      {error && <p className="mt-3 text-sm font-medium text-brand-700">{error}</p>}
      <button type="submit" disabled={busy} className={`${btnRed} mt-6 w-full min-h-12`}>
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null} Sign in
      </button>
    </form>
  );
}

function Panel({ title, count, children }) {
  return (
    <section className="rounded-2xl border border-ink-200 bg-white p-5 sm:p-7">
      <h2 className="text-xl font-bold">
        {title}
        {count !== undefined && <span className="ml-2 text-base font-medium text-ink-500">({count})</span>}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Pending({ attempt, act }) {
  const [name, setName] = useState(attempt.full_name);
  return (
    <li className="flex flex-col gap-4 border-b border-ink-200 py-5 last:border-b-0 lg:flex-row lg:items-end">
      <div className="grow">
        <label className="field-label" htmlFor={`name-${attempt.id}`}>
          Name on certificate
        </label>
        <input
          id={`name-${attempt.id}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="field min-h-11 focus:border-ink-950 focus:ring-brand-100"
        />
        <p className="mt-2 text-sm text-ink-600">
          {attempt.email} · scored {pct(attempt.percent)} · {fmtDate(attempt.submitted_at)} · {attempt.cohort}
          {attempt.name_confirmed ? " · name confirmed by student" : " · name NOT confirmed"}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className={btnRed}
          onClick={() =>
            window.confirm(`Issue a certificate to "${name.trim()}" and email it to ${attempt.email}?`) &&
            act("issue", { attemptId: attempt.id, fullName: name }, "Certificate issued")
          }
        >
          Issue certificate
        </button>
        <button
          type="button"
          className={btnLine}
          onClick={() =>
            window.confirm("Hide this pass from the list without issuing a certificate?") &&
            act("dismiss", { attemptId: attempt.id }, "Removed from the list")
          }
        >
          Dismiss
        </button>
      </div>
    </li>
  );
}

function CertRow({ c, act }) {
  const revoked = c.status === "revoked";
  return (
    <li className="flex flex-col gap-3 border-b border-ink-200 py-5 last:border-b-0 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="font-semibold text-ink-950">
          {c.full_name}{" "}
          <span
            className={`ml-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              revoked ? "bg-ink-200 text-ink-800" : "bg-brand-50 text-brand-700"
            }`}
          >
            {revoked ? "Revoked" : "Valid"}
          </span>
        </p>
        <p className="mt-1 text-sm text-ink-600">
          <a href={`/verify/${c.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-950 underline">
            {c.id}
          </a>{" "}
          · {c.email} · {c.cohort} · completed {fmtDate(c.completed_on)} · {pct(c.score_percent)}
          {c.emailed_at ? ` · emailed ${fmtDate(c.emailed_at)}` : " · not emailed yet"}
        </p>
        {revoked && c.revoked_reason && <p className="mt-1 text-sm text-ink-600">Reason: {c.revoked_reason}</p>}
        {c.name_history?.length > 0 && (
          <p className="mt-1 text-sm text-ink-500">Earlier name: {c.name_history.map((h) => h.name).join(", ")}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`/api/admin?op=pdf&id=${encodeURIComponent(c.id)}`} className={btnLine}>
          <Download className="size-4" aria-hidden="true" /> PDF
        </a>
        <button
          type="button"
          className={btnLine}
          onClick={() => {
            const fullName = window.prompt("Corrected full name (the certificate ID stays the same):", c.full_name);
            if (fullName && fullName.trim() !== c.full_name) act("rename", { id: c.id, fullName }, "Name corrected and certificate re-sent");
          }}
        >
          <PenLine className="size-4" aria-hidden="true" /> Correct name
        </button>
        {revoked ? (
          <button type="button" className={btnLine} onClick={() => act("restore", { id: c.id }, "Certificate restored")}>
            <RotateCcw className="size-4" aria-hidden="true" /> Restore
          </button>
        ) : (
          <>
            <button
              type="button"
              className={btnLine}
              onClick={() => window.confirm(`Email ${c.id} to ${c.email} again?`) && act("resend", { id: c.id }, "Email sent")}
            >
              <Mail className="size-4" aria-hidden="true" /> Resend
            </button>
            <button
              type="button"
              className={`${btnLine} hover:border-brand-600 hover:text-brand-700`}
              onClick={() => {
                const reason = window.prompt(`Revoke ${c.id}? The verify page will show it as revoked.\n\nReason (optional):`);
                if (reason !== null) act("revoke", { id: c.id, reason }, "Certificate revoked");
              }}
            >
              <ShieldOff className="size-4" aria-hidden="true" /> Revoke
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function Settings({ settings, act }) {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const field = (key, label, props = {}) => (
    <div>
      <label className="field-label" htmlFor={`set-${key}`}>
        {label}
      </label>
      <input
        id={`set-${key}`}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="field min-h-11 focus:border-ink-950 focus:ring-brand-100"
        {...props}
      />
    </div>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act("settings", form, "Settings saved");
      }}
      className="grid gap-4 sm:grid-cols-[8rem_1fr_1fr_auto] sm:items-end"
    >
      {field("passMark", "Pass mark (%)", { type: "number", min: 1, max: 100 })}
      {field("cohort", "Current cohort")}
      {field("courseName", "Course name")}
      <button type="submit" className={btnRed}>
        Save
      </button>
    </form>
  );
}

export default function Admin() {
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      setState({ data: await api("data") });
    } catch (err) {
      setState(err.status === 401 ? { signedOut: true } : { error: err.message });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = useCallback(
    async (op, body, okText) => {
      setNotice({ busy: true, text: "Working..." });
      try {
        const res = await api(op, body);
        const warn = res.emailed === false ? " (but the email could not be sent: use Resend)" : "";
        setNotice({ ok: true, text: `${okText}${res.certificate ? ` (${res.certificate.id})` : ""}${warn}.` });
        await load();
      } catch (err) {
        setNotice({ ok: false, text: err.message });
        if (err.status === 401) setState({ signedOut: true });
      }
    },
    [load],
  );

  const certs = useMemo(() => {
    const list = state.data?.certificates || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => [c.id, c.full_name, c.email, c.cohort].some((v) => String(v).toLowerCase().includes(q)));
  }, [state.data, query]);

  const d = state.data;

  return (
    <>
      <Seo {...pageMeta("admin")} />
      <header className="bg-ink-950 pt-28 pb-10">
        <Container className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-brand-300">Admin</p>
            <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">Certificates</h1>
          </div>
          {d && (
            <button
              type="button"
              onClick={async () => {
                await api("logout", {}).catch(() => {});
                setState({ signedOut: true });
              }}
              className={`${btn} border border-white/25 text-white hover:border-white`}
            >
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          )}
        </Container>
      </header>

      <section className="min-h-[60vh] bg-paper py-10 sm:py-14">
        <Container className="space-y-6">
          {state.loading && (
            <p className="flex items-center gap-2 text-ink-600">
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Loading...
            </p>
          )}
          {state.signedOut && <Login onDone={load} />}
          {state.error && <p className="text-brand-700">{state.error}</p>}

          <div aria-live="polite">
            {notice && (
              <p
                className={`rounded-xl px-4 py-3 text-sm font-medium ${
                  notice.busy ? "bg-ink-100 text-ink-800" : notice.ok ? "bg-ink-950 text-white" : "bg-brand-50 text-brand-700"
                }`}
              >
                {notice.text}
              </p>
            )}
          </div>

          {d && (
            <>
              <Panel title="Waiting for approval" count={d.pending.length}>
                {d.pending.length ? (
                  <ul>
                    {d.pending.map((a) => (
                      <Pending key={a.id} attempt={a} act={act} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-ink-600">No passes waiting. New passes from the exam appear here.</p>
                )}
              </Panel>

              <Panel title="Certificates" count={d.certificates.length}>
                <div className="relative max-w-md">
                  <Search className="absolute top-3.5 left-3.5 size-4 text-ink-400" aria-hidden="true" />
                  <label htmlFor="cert-search" className="sr-only">
                    Search certificates
                  </label>
                  <input
                    id="cert-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name, email or ID"
                    className="field min-h-11 pl-10 focus:border-ink-950 focus:ring-brand-100"
                  />
                </div>
                {certs.length ? (
                  <ul className="mt-2">
                    {certs.map((c) => (
                      <CertRow key={c.id} c={c} act={act} />
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 text-ink-600">{query ? "No certificates match." : "No certificates yet."}</p>
                )}
              </Panel>

              <Panel title="Exam settings">
                <Settings settings={d.settings} act={act} />
                <p className="mt-3 text-sm text-ink-500">
                  The pass mark and cohort apply to exam attempts submitted from now on.
                </p>
              </Panel>

              <Panel title="All exam attempts" count={d.attempts.length}>
                {d.attempts.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[36rem] text-left text-sm">
                      <thead className="text-ink-500">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Date</th>
                          <th className="py-2 pr-4 font-medium">Name</th>
                          <th className="py-2 pr-4 font-medium">Email</th>
                          <th className="py-2 pr-4 font-medium">Score</th>
                          <th className="py-2 font-medium">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-200">
                        {d.attempts.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2.5 pr-4">{fmtDate(a.submitted_at)}</td>
                            <td className="py-2.5 pr-4">{a.full_name}</td>
                            <td className="py-2.5 pr-4">{a.email}</td>
                            <td className="py-2.5 pr-4">{pct(a.percent)}</td>
                            <td className={`py-2.5 font-semibold ${a.passed ? "text-ink-950" : "text-brand-700"}`}>
                              {a.passed ? "Passed" : "Not passed"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-ink-600">No attempts yet.</p>
                )}
              </Panel>
            </>
          )}
        </Container>
      </section>
    </>
  );
}
