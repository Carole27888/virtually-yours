import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { SocialIcons, liveSocials } from "../ui/SocialLinks.jsx";
import { AGENCY_NAME } from "../../data/site.js";

/**
 * "Follow us" pop-up with the social icons.
 *
 * - Appears a few seconds after a visitor lands, so it never blocks the
 *   page straight away (Google penalises pop-ups that cover content on arrival).
 * - Once closed, or once a link is clicked, it stays hidden for that visitor
 *   for HIDE_DAYS.
 * - Only shows networks that have a real link, and does not show at all
 *   until at least one does.
 */
const DELAY_MS = 6000;
const HIDE_DAYS = 14;
const STORAGE_KEY = "social-popup-closed";

function recentlyClosed() {
  try {
    const at = Number(localStorage.getItem(STORAGE_KEY));
    return at > 0 && Date.now() - at < HIDE_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function rememberClosed() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Private browsing or storage blocked: it simply may show again next visit.
  }
}

export default function SocialPopup() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef(null);

  // Decide after the page has loaded in the browser (never during prerender).
  useEffect(() => {
    if (!liveSocials.length || recentlyClosed()) return;
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    dialogRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  function close() {
    rememberClosed();
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm motion-safe:animate-[fade-in_200ms_ease-out]" onClick={close} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="social-popup-title"
        className="relative w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl outline-none motion-safe:animate-[pop-in_250ms_ease-out]"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full text-ink-600 transition hover:bg-paper-200 hover:text-ink-950"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <p className="eyebrow">Stay in touch</p>
        <h2 id="social-popup-title" className="mt-3 text-2xl font-bold text-ink-950">
          Follow {AGENCY_NAME}
        </h2>
        <p className="mt-3 text-ink-700">Practical tips on delegation, systems and getting your time back.</p>
        <SocialIcons items={liveSocials} className="mt-6 justify-center" iconClassName="size-14" onClick={close} />
      </div>
    </div>
  );
}
