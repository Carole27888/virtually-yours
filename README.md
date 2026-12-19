# Agency Website

A multi-page website for a full-service virtual assistant and digital services agency.
Built with React, Vite, Tailwind CSS and React Router. Ready to deploy on Vercel.

All the words, services, prices and team members live in plain data files in
`src/data/`, so you can update content without touching any page code.

---

## 1. Run it on your computer

You need [Node.js](https://nodejs.org) version 20 or newer.

```bash
npm install      # first time only
npm run dev      # start the site at http://localhost:5173
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the live site into the `dist/` folder |
| `npm run preview` | Serves the built site at http://localhost:4173 to check it |

---

## 2. Edit the content

Every file in `src/data/` is commented. Open it, change the text between the quotes, and
save. The dev server updates the page straight away.

| File | What it controls |
| --- | --- |
| `site.js` | **Agency name**, email, location, social links, Calendly link, form endpoints, menus, main call to action |
| `seo.js` | Page titles and Google descriptions for each fixed page |
| `home.js` | Home page hero, pain points, final call to action |
| `services.js` | The 7 services. Each one creates a page at `/services/<slug>` |
| `industries.js` | The industry sections on `/industries` |
| `process.js` | The 5 "How it works" steps and the "Your first 30 days" timeline |
| `pricing.js` | Plans, custom team, add-ons, pricing FAQ and the time-back calculator text |
| `security.js` | The "Your data is safe with us" section (home page and How It Works) |
| `testimonials.js` | Client testimonials (placeholders for now) |
| `team.js` | Founder bio and photo, plus team member cards |
| `about.js` | Story, mission and values |
| `careers.js` | Roles, requirements, benefits and application form options |
| `contact.js` | Contact page text and budget ranges |
| `blog.js` | Blog page heading text. The posts themselves are Markdown files in `content/blog/` |
| `legal.js` | Privacy Policy and Terms of Service |

### Placeholders

Anything in `[SQUARE BRACKETS]` is a placeholder, for example `[EMAIL]`, `[PRICE]` or
`[CALENDLY LINK]`. The site highlights placeholders in yellow, and placeholder links are
not clickable until you replace them. Search the project for `[` to find them all.

Placeholder testimonials and team members have `isPlaceholder: true` and show a
"Placeholder" label. Before launch, either replace them with real ones (and set
`isPlaceholder: false`), or set `showPlaceholders: false` in `site.js` to hide any that are
left. A section with nothing left to show disappears completely.

### Common tasks

- **Add a team member:** copy one of the objects in the `team` list in `team.js`. Put
  photos in `public/images/` and set `photo: "/images/their-photo.jpg"`. Use `photo: null`
  to show their initials instead.
- **Add your founder photo:** save a square photo (at least 800 x 800) as
  `public/images/founder.jpg` and set `photo: "/images/founder.jpg"` in `team.js`.
- **Add a blog post:** see "Publishing a blog post" below.
- **Use a different icon:** pick one at [lucide.dev/icons](https://lucide.dev/icons), add it
  to `src/lib/icons.jsx` (import it and add it to `registry`), then use its name in a data file.

### Publishing a blog post

Each post is one Markdown file in `content/blog/`. To publish:

1. Copy `content/blog/_template.md` and rename the copy using lowercase words and
   hyphens. The file name becomes the address: `how-to-delegate-email.md` is published
   at `/blog/how-to-delegate-email`. Do not rename a file after it is live, or old links
   will break.
2. Fill in the details at the top (`title`, `date`, `category`, `excerpt`), write the post
   and delete the template's notes.
3. Remove the `draft: true` line, then commit and push. The site rebuilds and the post
   appears on the blog page, on the home page, in the sitemap and in the RSS feed
   (`/rss.xml`).

**Length:** Google sets no minimum word count, but pages that answer a question fully rank
better. Aim for 1,000 to 1,500 words. The build prints a warning for any post under 600
words, or with no excerpt.

**Categories:** keep to a handful (for example Delegation, Systems, Productivity, Hiring,
Growth). The blog page builds its filter buttons from the categories in use.

**Cover photos:** each post can have a cover photo (`image`, `imageSmall`, `imageAlt` and
`imageCredit` at the top of the file). It shows on the blog cards, at the top of the post
and in link previews on social media. Save it in `public/images/blog/` at about 1600 x 840,
with a smaller copy at about 800 x 420. The current photos are from Unsplash, which allows
free use on business websites.

**Images inside a post:** put them in `public/images/blog/` and add
`![Description](/images/blog/name.jpg)` on its own line.

### Scheduling blog posts

Give a post a future `date` and push it whenever it is ready. It stays hidden, and out of
the site's code, until it goes live. Because the site is built ahead of time, a scheduled
post goes live the first time the site is rebuilt on or after its date.
Vercel Cron rebuilds the site every morning between 6:00 and 7:00 Nairobi time: it calls
`api/rebuild.js` (scheduled in `vercel.json`), which triggers the deploy hook. Setup:

1. In Vercel, open the project, then **Settings > Git > Deploy Hooks**. Create a hook named
   "Daily rebuild" for the `master` branch and copy the URL.
2. In Vercel, **Settings > Environment Variables**, add `VERCEL_DEPLOY_HOOK` (the hook URL)
   and `CRON_SECRET` (any long random text), then redeploy.
3. Check it under **Settings > Cron Jobs**, where **Run** starts it by hand.

`.github/workflows/daily-rebuild.yml` is a backup that does the same from GitHub, using a
repository secret named `VERCEL_DEPLOY_HOOK`. GitHub often starts these late or skips them,
so do not rely on it alone. Without either, scheduled posts appear the next time you push.

### Writing rule

Keep copy free of em dashes. Use a full stop, comma or colon instead.

---

## 3. Change the agency name

Open `src/data/site.js` and change one line:

```js
export const AGENCY_NAME = "Virtually Handled Co.";
```

The page titles, link previews, footer, About, Careers and legal pages all update.

**Logo:** the site uses one file, `public/logo.png`, exactly as supplied (it is never
recoloured). It appears in the header and footer and is the browser tab icon. To change the
logo, replace that file with a new one of the same name. If your logo is a symbol without
the agency name in it, set `logo.showName: true` in `src/data/site.js` and the name is
printed beside it.

Also update:
- `name` in `package.json` (optional, not shown anywhere)
- `public/og-image.png`, the image shown when someone shares a link (see section 7)

---

## 4. Change the colours and fonts

All colours are defined once, in `src/index.css`, inside the `@theme { ... }` block:

| Token | Current colour | Used for |
| --- | --- | --- |
| `primary-50` to `primary-950` | Deep forest green, `#1F3D2B` is `primary-900` | Dark sections, footer, dark buttons, icon badges, tints |
| `accent-50` to `accent-900` | Clay / terracotta, `#C2603E` is `accent-500` | Main buttons, small labels, key numbers (used sparingly) |
| `ink-50` to `ink-950` | Warm neutrals, `#1A1A1A` is `ink-950` | Headings, body text, borders and lines |
| `paper`, `paper-200` | Warm off-white `#F7F3EC` and a slightly deeper tone | Page background and alternating sections |

To change the palette, replace those hex values and keep the same shade numbers. Tools
like [uicolors.app](https://uicolors.app) generate a full scale from a single colour.
Lower numbers are lighter, higher numbers are darker.

The design is intentionally flat: no gradients, glows or shadows. Cards are white on the
off-white page with thin borders.

Also update `theme-color` in `index.html` (the browser bar colour on phones) and
`primary_color` in `src/components/CalendlyEmbed.jsx`.

**Fonts** are self-hosted (no Google Fonts requests). To change them, install another
[Fontsource](https://fontsource.org) font, for example `npm install @fontsource-variable/manrope`,
then update the `@import` lines and `--font-sans` / `--font-display` in `src/index.css`.

---

## 5. Connect the forms

The contact form and careers application form use [Formspree](https://formspree.io), so you
don't need your own server.

1. Create a free Formspree account.
2. Create two forms: one for "Contact" and one for "Careers".
3. Copy each form's endpoint, which looks like `https://formspree.io/f/abcdwxyz`.
4. Paste them into `src/data/site.js`:

   ```js
   forms: {
     contact: "https://formspree.io/f/abcdwxyz",
     careers: "https://formspree.io/f/efghwxyz",
   },
   ```

5. Submit each form once on your live site and confirm the email in Formspree.

Visitors see a success message after sending, or a clear error message if something goes
wrong. Until the endpoints are set, the forms show a "not connected yet" message.

**CV uploads:** Formspree accepts file uploads on paid plans only, so `forms.allowFileUploads`
in `src/data/site.js` is `false`. Applicants paste a link to their CV (Google Drive,
Dropbox) instead. If you upgrade Formspree, set it to `true` and the "Upload your CV" field
comes back, with the link as an alternative.

Spam protection: both forms include a hidden honeypot field. You can turn on reCAPTCHA in
your Formspree settings too.

**Calendly:** set `calendlyUrl` in `site.js` to your scheduling link, for example
`https://calendly.com/your-name/discovery-call`. It appears on the Contact page, and every
"Book a free discovery call" button links there.

---

## 6. Deploy to Vercel

1. Put the project on GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial site"
   ```
   Then create an empty repository on GitHub and follow its instructions to push.
2. Go to [vercel.com](https://vercel.com), sign in with GitHub and click **Add New Project**.
3. Import the repository. Vercel detects Vite automatically:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Click **Deploy**.
5. Add your domain under **Settings > Domains**.
6. **Important:** set `url` in `src/data/site.js` to your live domain (for example
   `https://www.youragency.com`) and push the change. The sitemap, canonical URLs and link
   previews all use it.

Every push to GitHub redeploys the site automatically.

---

## 7. SEO, AI search and link previews

- **Prerendered pages.** Every build turns each page into finished HTML: the full page text
  plus its own title, meta description, canonical URL and Open Graph / Twitter tags. Google,
  Bing, AI tools (ChatGPT, Perplexity, Claude) and link previews on WhatsApp, Facebook and
  LinkedIn can all read it without running JavaScript. React then takes over in the browser.
  `src/entry-server.jsx` renders the pages and `scripts/postbuild.mjs` writes them.
- **Titles and descriptions** for fixed pages are in `src/data/seo.js`. Services and blog
  posts use their own title and summary, or `seoTitle` / `seoDescription` if set. The build
  warns if a title is over 60 characters, a description over 155, a page does not have
  exactly one `<h1>`, or an image has no alt text.
- **Structured data (JSON-LD)** on every page describes the business (Organization,
  ProfessionalService with services and prices, WebSite). `/faq` and each service page also
  carry FAQPage data, and blog posts carry BlogPosting. It is built from the data files in
  `src/lib/schema.js`, so it always matches the visible site.
- **FAQ:** questions live in `src/data/faq.js`. All of them show on `/faq`, and the ones
  marked `onHome: true` show on the home page. The first sentence of every answer must answer
  the question on its own. Prices and pricing questions come from `pricing.js`.
- **Generated files** on every build: `sitemap.xml`, `robots.txt`, `rss.xml`, `404.html` and
  `llms.txt` (a plain-text summary of the business for AI tools). They are generated rather
  than kept in `public/`, so new pages, posts and price changes are included automatically.
- The default share image is `public/og-image.png` (1200 x 630). Blog posts use their cover
  photo.

## 8. VA Training certificates

Students sit the final exam as a Google Forms quiz. Each submission is sent to the website,
which stores it, emails the student their result, and lists passes on **/admin** for you to
approve. Approving creates the certificate (ID like `VH-2027-0014`), a PDF, and emails it.
Anyone can check a certificate at **/verify** (or by scanning its QR code).

**How it fits together**

| Part | Where |
| --- | --- |
| Final exam (questions, answer key, marking) | Google Forms quiz, set up by `server/google-forms-exam.gs` |
| Attempts, certificates, settings | Supabase Postgres (tables in `server/schema.sql`) |
| Issue, correct, revoke, resend, pass mark, cohort | `/admin` (password: `ADMIN_PASSWORD`) |
| Public check | `/verify` and `/verify/VH-2027-0014` |
| Certificate PDF | drawn on request by `server/certificate-pdf.js` (never stored, so a corrected name is always current) |
| Emails | sent from info@ through Truehost SMTP (`server/mail.js`) |

**Environment variables (Vercel > Settings > Environment Variables)**

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Supabase > Connect > Transaction pooler connection string (port 6543), with your database password in it |
| `ADMIN_PASSWORD` | the password for /admin (at least 12 characters) |
| `ADMIN_SESSION_SECRET` | any random text, at least 32 characters (signs the admin login cookie) |
| `EXAM_WEBHOOK_SECRET` | any random text; paste the same value into the exam's Apps Script |
| `SMTP_HOST` / `SMTP_PORT` | `workplace.truehost.cloud` / `465` |
| `SMTP_USER` / `SMTP_PASS` | `info@virtuallyhandledco.com` and its mailbox password |

**Signature:** to add a handwritten signature to the certificate, save it as
`server/assets/signature.png` (transparent background).

**Testing locally:** `npm run build`, start a Postgres database, load `server/schema.sql`,
set the variables above (use `MAIL_DEV_DIR=/some/folder` instead of the SMTP ones to save
emails as files) and run `npm run dev:api`.

---

## Project structure

```
├── index.html               HTML shell (default meta tags between the seo markers)
├── vercel.json              clean URLs, /verify/:id rewrite, daily rebuild cron
├── api/                     server functions (rebuild, exam results, verify, admin, PDFs)
├── server/                  server-only code: database, certificate PDF, email, schema.sql
├── scripts/postbuild.mjs    prerendered pages, structured data, sitemap, robots, RSS, llms.txt
├── public/                  favicon, share image, images
└── src/
    ├── data/                ALL CONTENT (edit these)
    ├── index.css            colour and font tokens, shared styles
    ├── lib/                 SEO helpers, icon registry, date formatting
    ├── components/
    │   ├── layout/          header, footer, page layout
    │   ├── ui/              buttons, sections, accordion, placeholders, logo
    │   ├── sections/        cards, process steps, testimonials, CTA banner
    │   ├── forms/           contact and careers forms
    │   ├── CalendlyEmbed.jsx
    │   └── Seo.jsx
    └── pages/               one file per page
```

## Before going live

These are still placeholders. Search the project for `[` to find them.

**Pending items you named**

- [ ] **Social media links:** Instagram, Facebook, LinkedIn, TikTok and X under `socials` in
      `src/data/site.js`. Until each is set, its footer icon shows dimmed and is not clickable.

**Also still to decide**

- [ ] **Legal review:** the Privacy Policy and Terms (`src/data/legal.js`) are filled in.
      Have a lawyer review them before launch.

**Hidden until you add real content**

`showPlaceholders` is `false` in `src/data/site.js`, so placeholder testimonials and team
members do not appear anywhere. The testimonials section on the home page and the team
section on the About page are hidden entirely. To show them, replace the entries in
`testimonials.js` / `team.js` with real ones and set `isPlaceholder: false` on each.
