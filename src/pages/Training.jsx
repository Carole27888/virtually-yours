import { Award, CalendarDays, Check, ChevronDown, Clock, ExternalLink, ListChecks, Tag } from "lucide-react";
import Seo from "../components/Seo.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import { Container } from "../components/ui/Section.jsx";
import { SafeLink } from "../components/ui/Placeholder.jsx";
import { WhatsAppIcon } from "../lib/icons.jsx";
import { site } from "../data/site.js";
import { pageMeta } from "../lib/seo.js";
import {
  applyCopy,
  certificate,
  curriculum,
  forYou,
  format,
  talentPool,
  trainer,
  trainingFaqs,
  trainingHero,
  trainingPrice,
} from "../data/training.js";

const formatIcons = { calendar: CalendarDays, clock: Clock, tasks: ListChecks, award: Award };

/**
 * "Save my spot" button. Scrolls smoothly to the application form every
 * time it is tapped (a router link would not scroll again once the
 * address already ends in #apply).
 */
function SpotButton({ children, className = "" }) {
  function onClick(event) {
    const target = document.getElementById("apply");
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(window.history.state, "", "#apply");
  }
  return (
    <a
      href="#apply"
      onClick={onClick}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-500 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-brand-600 ${className}`}
    >
      {children}
    </a>
  );
}

function Heading({ eyebrow, title, text, dark = false, center = false, className = "" }) {
  return (
    <div className={`max-w-3xl ${center ? "mx-auto text-center" : ""} ${className}`}>
      {eyebrow && <p className={`eyebrow ${dark ? "text-brand-300" : "text-brand-600"}`}>{eyebrow}</p>}
      <h2 className={`mt-4 text-3xl font-bold sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1] ${dark ? "text-white" : ""}`}>
        {title}
      </h2>
      {text && <p className={`mt-5 text-lg leading-relaxed ${dark ? "text-ink-200" : "text-ink-600"}`}>{text}</p>}
    </div>
  );
}

function CheckItems({ items, className = "" }) {
  return (
    <ul className={`space-y-4 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-3.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
            <Check className="size-4" strokeWidth={3} aria-hidden="true" />
          </span>
          <span className="text-lg text-ink-800">{item}</span>
        </li>
      ))}
    </ul>
  );
}

const sectionCls = "py-16 sm:py-24";

export default function Training() {
  return (
    <>
      <Seo {...pageMeta("training")} />

      {/* Hero */}
      <header className="relative overflow-hidden bg-ink-950 pt-32 pb-16 sm:pt-40 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 size-[32rem] rounded-full bg-brand-500/20 blur-3xl"
        />
        <Container className="relative">
          <div className="max-w-3xl">
            <p className="eyebrow text-brand-300">{trainingHero.eyebrow}</p>
            <h1 className="mt-5 text-4xl font-extrabold text-white sm:text-5xl lg:text-6xl lg:leading-[1.05]">
              {trainingHero.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-200 sm:text-xl">{trainingHero.text}</p>
            <ul className="mt-8 flex flex-wrap gap-3">
              {trainingHero.badges.map((badge, i) => {
                const BadgeIcon = i === 0 ? CalendarDays : Tag;
                return (
                  <li
                    key={badge}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white"
                  >
                    <BadgeIcon className="size-4 text-brand-300" aria-hidden="true" />
                    {badge}
                  </li>
                );
              })}
            </ul>
            <SpotButton className="mt-9 w-full sm:w-auto">{trainingHero.cta}</SpotButton>
          </div>
        </Container>
      </header>

      {/* Is this for you? */}
      <section className={`${sectionCls} bg-paper`}>
        <Container className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Heading eyebrow={forYou.eyebrow} title={forYou.title} />
          <Reveal>
            <CheckItems items={forYou.items} />
          </Reveal>
        </Container>
      </section>

      {/* What you'll learn */}
      <section className={`${sectionCls} bg-paper-200`}>
        <Container>
          <Heading eyebrow={curriculum.eyebrow} title={curriculum.title} />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {curriculum.items.map((item, i) => (
              <Reveal as="li" key={item} delay={i * 60} className="card flex items-start gap-4 p-6!">
                <span className="font-display text-2xl font-extrabold text-brand-600" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="pt-1 text-lg font-semibold text-ink-950">{item}</span>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      {/* How it works */}
      <section className={`${sectionCls} bg-ink-950`}>
        <Container>
          <Heading eyebrow={format.eyebrow} title={format.title} dark />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {format.items.map((item, i) => {
              const ItemIcon = formatIcons[item.icon];
              return (
                <Reveal
                  as="li"
                  key={item.text}
                  delay={i * 60}
                  className="rounded-2xl border border-white/10 bg-white/5 p-6"
                >
                  <span className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-500 text-white">
                    <ItemIcon className="size-6" aria-hidden="true" />
                  </span>
                  <p className="mt-5 text-lg font-semibold text-white">{item.text}</p>
                </Reveal>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* Certificate */}
      <section className={`${sectionCls} bg-paper-200`}>
        <Container>
          <Heading eyebrow={certificate.eyebrow} title={certificate.title} text={certificate.text} />
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {certificate.steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 60} className="card p-6!">
                <span className="flex size-10 items-center justify-center rounded-full bg-ink-950 font-display font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-600">{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      {/* After the training + trainer */}
      <section className={`${sectionCls} bg-paper`}>
        <Container className="grid gap-6 lg:grid-cols-2">
          {[talentPool, trainer].map((block, i) => (
            <Reveal key={block.title} delay={i * 80} className="card border-t-4 border-t-brand-500">
              <p className="eyebrow text-brand-600">{block.eyebrow}</p>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{block.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-ink-700">{block.text}</p>
            </Reveal>
          ))}
        </Container>
      </section>

      {/* Pricing */}
      <section className={`${sectionCls} bg-paper-200`}>
        <Container>
          <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2">
            {trainingPrice.options.map((option, i) => (
              <Reveal
                key={option.title}
                delay={i * 80}
                className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-ink-200"
              >
                <div className="bg-ink-950 px-6 py-8 text-center sm:px-8">
                  <h2 className="eyebrow text-brand-300">{option.title}</h2>
                  <p className="mt-3 font-display text-5xl font-extrabold text-white sm:text-6xl">{option.price}</p>
                </div>
                <div className="flex flex-1 flex-col px-6 py-6 text-center sm:px-8">
                  <p className="text-lg leading-relaxed text-ink-800">{option.text}</p>
                  {option.note && <p className="mt-4 text-sm leading-relaxed text-ink-600">{option.note}</p>}
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mx-auto mt-8 max-w-4xl rounded-3xl bg-white px-6 py-8 ring-1 ring-ink-200 sm:px-10">
            <ul className="grid gap-4 sm:grid-cols-2">
              {trainingPrice.lines.map((line) => (
                <li key={line} className="flex gap-3">
                  <Check className="mt-0.5 size-5 shrink-0 text-brand-600" strokeWidth={3} aria-hidden="true" />
                  <span className="text-ink-800">{line}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex items-center justify-center gap-2 text-center font-semibold text-ink-950">
              <WhatsAppIcon className="size-5 shrink-0" />
              {trainingPrice.paymentNote}
            </p>
            <div className="mt-6 text-center">
              <SpotButton className="w-full sm:w-auto">{trainingPrice.cta}</SpotButton>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Application form */}
      <section id="apply" className={`${sectionCls} bg-paper`}>
        <Container>
          <div className="mx-auto max-w-2xl">
            <Heading title={applyCopy.title} text={applyCopy.text} center />
            <div className="mt-10 rounded-3xl border border-ink-200 bg-white p-6 text-center sm:p-10">
              <SafeLink
                href={site.forms.trainingGoogleForm}
                placeholderClassName="opacity-50"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-brand-600 sm:w-auto"
              >
                {applyCopy.submit}
                <ExternalLink className="size-4" aria-hidden="true" />
              </SafeLink>
              <p className="mt-4 text-sm text-ink-600">{applyCopy.formNote}</p>

              <div className="mt-8 border-t border-ink-200 pt-8">
                <p className="font-semibold text-ink-950">{applyCopy.alreadyApplied}</p>
                <a
                  href={applyCopy.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full border border-ink-300 bg-white px-7 py-3 font-semibold text-ink-950 transition hover:border-ink-950 sm:w-auto"
                >
                  <WhatsAppIcon className="size-5" />
                  {applyCopy.whatsappLabel}
                </a>
                <p className="mt-3 text-sm text-ink-600">{applyCopy.whatsappNote}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section className={`${sectionCls} bg-paper-200`}>
        <Container>
          <div className="mx-auto max-w-3xl">
            <Heading eyebrow="FAQ" title="Questions about the training" center />
            <div className="mt-10 divide-y divide-ink-200 rounded-2xl border border-ink-200 bg-white">
              {trainingFaqs.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-start px-5 py-5 sm:px-8 justify-between gap-6 font-display text-lg font-semibold text-ink-950 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown
                      className="mt-1 size-5 shrink-0 text-brand-600 transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="-mt-2 px-5 pr-14 pb-5 leading-relaxed text-ink-600 sm:px-8 sm:pr-16">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
