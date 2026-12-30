/**
 * VA TRAINING PAGE (/training)
 * --------------------------------------------------------------
 * All the copy for the training page. Edit the text here and the
 * page updates. Applications go through a Google Form: paste its link
 * into `forms.trainingGoogleForm` in src/data/site.js.
 */

/**
 * Facts for search engines (structured data in the page's HTML).
 * Keep these in step with the copy below when the next cohort opens.
 */
export const trainingCourse = {
  name: "Virtual Assistant Training for Beginners",
  description:
    "A practical, beginner-friendly online virtual assistant training: inbox and calendar management, everyday VA tools, client communication, a Canva portfolio with samples, and how to find clients. Ends with a final exam and certificate.",
  startDate: "2027-01-11",
  days: 10,
  hoursPerDay: 2,
  price: 40,
  currency: "USD",
};

/** The fee in one line, used wherever the price is mentioned. */
export const feeSummary = "$40, or 2 instalments of $20";

export const trainingHero = {
  eyebrow: "VA Training · Cohort 1",
  title: "Become a virtual assistant this January",
  text: "A practical, beginner-friendly training by Virtually Handled Co.",
  badges: ["Starts Monday, 11 January 2027", feeSummary],
  cta: "Save my spot",
};

export const forYou = {
  eyebrow: "Is this for you?",
  title: "Made for beginners",
  items: [
    "You want to work online but don't know where to start",
    "You've been applying with no replies",
    "You have no experience and no portfolio yet",
    "You want real skills, not motivational talk",
  ],
};

export const curriculum = {
  eyebrow: "What you'll learn",
  title: "Skills clients pay for",
  items: [
    "Inbox and calendar management",
    "The tools VAs use every day",
    "Talking to clients like a pro",
    "Building your portfolio in Canva, with samples",
    "Finding clients and applying the right way",
  ],
};

export const format = {
  eyebrow: "How it works",
  title: "2 weeks. Real practice.",
  items: [
    { icon: "calendar", text: "2 weeks, 10 modules" },
    { icon: "clock", text: "About 2 hours a day" },
    { icon: "tasks", text: "Practical tasks, not only theory" },
    { icon: "award", text: "Final exam and certificate at the end" },
  ],
};

export const certificate = {
  eyebrow: "Your certificate",
  title: "Sit the final exam, get certified",
  text: "The certificate is part of the training, not an extra. It shows clients that you have done the work and learned the skills.",
  steps: [
    { title: "Sit the final exam", text: "At the end of your cohort, sit the final exam and receive your certificate." },
    { title: "Missed it? One free retake", text: "Sit the exam with the next cohort, at no extra cost, and get your certificate." },
    { title: "Missed both? Book a special exam", text: "Pay a $10 fee and we will set up a special exam for you, then give you your certificate." },
  ],
};

export const talentPool = {
  eyebrow: "After the training",
  title: "Join our talent pool",
  text: "Everyone who completes the training joins the Virtually Handled Co talent pool. When client work comes in, the talent pool is where we look first.",
};

export const trainer = {
  eyebrow: "Your trainer",
  title: "Trained by someone who does the work",
  text: "Your trainer is an Executive Assistant with 4 years of experience supporting US brands in real estate, coaching, wedding photography and youth basketball.",
};

export const trainingPrice = {
  options: [
    {
      title: "Pay in full",
      price: "$40",
      text: "Pay once and you're all set.",
    },
    {
      title: "Pay in 2 instalments",
      price: "$20 + $20",
      text: "$20 to reserve your spot before 11 January, then $20 before week 2 starts (18 January).",
      note: "Your certificate and talent pool place are issued once the full $40 is paid.",
    },
  ],
  lines: [
    "Certificate included when you sit the final exam",
    "What you need: a laptop, stable internet and about 2 hours a day",
  ],
  paymentNote: "Payment details are shared on WhatsApp after you apply.",
  cta: "Save my spot",
};

export const applyCopy = {
  title: "Apply for Cohort 1",
  text: "Fill this in and we will reach out with the next steps.",
  submit: "Apply now",
  formNote: "The form opens in a new tab and takes about 2 minutes.",
  alreadyApplied: "Already applied?",
  success: "Thank you! Your application is in. Tap below to get your payment details on WhatsApp and secure your spot.",
  whatsappLabel: "Continue on WhatsApp",
  whatsappUrl:
    "https://wa.me/254115733862?text=Hi%2C%20I%20just%20applied%20for%20the%20January%20VA%20training%20cohort.",
  whatsappNote: "We will also contact you on the WhatsApp number you gave us.",
};

export const trainingFaqs = [
  { q: "Do I need experience?", a: "No. The training is made for complete beginners." },
  { q: "Can I do it on my phone?", a: "You need a laptop for the practical tasks." },
  { q: "When does it start?", a: "Monday, 11 January 2027." },
  { q: "How long is it?", a: "2 weeks, 10 modules, about 2 hours a day." },
  {
    q: "Is the certificate included?",
    a: `Yes. The certificate is part of the training and is included in the fee (${feeSummary}).`,
  },
  {
    q: "When do I get my certificate?",
    a: "After you pass the final exam and your full fee is paid.",
  },
  {
    q: "What if I miss the final exam?",
    a: "You get one more chance: sit the exam with the next cohort, at no extra cost, and get your certificate. If you miss that one too, you can pay a $10 fee for a special exam we set up for you, and then get your certificate.",
  },
  {
    q: "What happens after the training?",
    a: "You join our talent pool, which we look at first when client work comes in.",
  },
  {
    q: "Can I pay in instalments?",
    a: "Yes. Pay $20 to reserve your spot before 11 January, and the remaining $20 before week 2 starts on 18 January.",
  },
  { q: "How do I pay?", a: "Apply using the form, then we send you the payment details on WhatsApp." },
];

export const careersTrainingBanner = {
  text: "Cohort 1 of our VA Training starts 11 January.",
  cta: "Learn more",
  href: "/training",
};
