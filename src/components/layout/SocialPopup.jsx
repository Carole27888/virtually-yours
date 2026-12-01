import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { SocialIcons, socials } from "../ui/SocialLinks.jsx";

/**
 * Small "Follow us" card in the bottom-right corner, just above the
 * WhatsApp button.
 *
 * - Appears a few seconds after a visitor lands and does not block the page.
 * - Once closed, or once a link is clicked, it stays hidden for that visitor
 *   for HIDE_DAYS.
 * - Shows every network in src/data/site.js. One still set to a
 *   [PLACEHOLDER] shows but is not clickable until its link is added.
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

  // Decide after the page has loaded in the browser (never during prerender).
  useEffect(() => {
    if (!socials.length || recentlyClosed()) return;
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    rememberClosed();
    setOpen(false);
  }

  if (!open) return null;

  return (
    <aside
      aria-labelledby="social-popup-title"
      className="fixed right-4 bottom-24 z-40 w-[calc(100%-2rem)] max-w-xs rounded-2xl bg-white p-4 pr-10 shadow-xl ring-1 ring-black/5 motion-safe:animate-[pop-in_250ms_ease-out] sm:right-6 sm:bottom-28"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full text-ink-600 transition hover:bg-paper-200 hover:text-ink-950"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
      <p id="social-popup-title" className="text-sm font-semibold text-ink-950">
        Follow us for tips and updates
      </p>
      <SocialIcons className="mt-3" iconClassName="size-9" onClick={close} />
    </aside>
  );
}
