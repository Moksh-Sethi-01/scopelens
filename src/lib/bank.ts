import type { Category } from "./types";

/** Features that sound clear but can be built in several ways. Asking costs nothing; guessing does. */
export type Ambiguous = { key: string; match: RegExp; settled: RegExp; label: string; question: string };
export const AMBIGUOUS: Ambiguous[] = [
  {
    key: "booking",
    match: /\b(?:book(?:ing|ings)?|appointments?|reservations?|reserve)\b/i,
    settled: /\b(?:approv\w*|confirm(?:s|ed)? (?:each|every|it|them|the)|request (?:a|the) (?:slot|booking|time)|sends? (?:a|the) (?:booking )?request|instant(?:ly)?|straight away|automatic(?:ally)?)\b/i,
    label: "How booking should work",
    question: "Should staff approve each booking request, or should customers book a free slot instantly?",
  },
  { key: "orders", match: /\border(?:s|ing)?\b/i, settled: /\b(?:pay (?:on|when|at)|cash on delivery|pay later|send(?:s)? the order)\b/i, label: "How online orders should work", question: "Should customers pay when they order, or just send the order to you?" },
  { key: "payments", match: /\b(?:payments?|pay online|checkout|take money)\b/i, settled: /\b(?:stripe|paypal|razorpay|upi|card|cards|apple pay|google pay)\b/i, label: "How online payment should work", question: "What should people pay for online, and which payment methods do you need?" },
  { key: "accounts", match: /\b(?:log ?in|sign ?(?:in|up)|accounts?|members?(?:hip)?(?: area)?)\b/i, settled: /\b(?:members? can|they can|users? can|staff can|only (?:staff|members))\b/i, label: "Who logs in and why", question: "Who needs to log in, and what should they be able to do?" },
  { key: "contact", match: /\b(?:contact(?: us| form| page)?|enquir(?:y|ies)|inquir(?:y|ies)|get in touch|reach us)\b/i, settled: /\b(?:contact form|enquiry form|phone|call|email|whatsapp|map)\b/i, label: "How visitors get in touch", question: "Should visitors use a form, a phone number, or both? Where should enquiries go?" },
  { key: "updates", match: /\b(?:updates?|edit|manage|change)\b.*\b(?:easy|easily|ourselves|myself|simple)\b|\b(?:easy|easily|simple)\b.*\b(?:update|edit|manage|change)\b/i, settled: /\b(?:cms|dashboard|you (?:will|can) update|monthly|every (?:week|month|day))\b/i, label: "Who updates the website", question: "Who will update the website, what will they change, and how often?" },
  { key: "chat", match: /\b(?:live chat|chat ?bot|chat with us)\b/i, settled: /\b(?:whatsapp|office hours|staff reply)\b/i, label: "How chat should work", question: "Who answers chat messages, and during which hours?" },
];
export const ambiguous = (s: string): Ambiguous | undefined => AMBIGUOUS.find((a) => a.match.test(s) && !a.settled.test(s));

/** What a freelancer needs before quoting. Code adds these when the message is silent. */
export type Need = { category: Category; label: string; question: string };
export const NEEDS: Record<"pages" | "text" | "images" | "both" | "deadline" | "budget" | "done" | "feature", Need> = {
  feature: { category: "feature", label: "What visitors should be able to do", question: "What should visitors be able to do on it?" },
  pages: { category: "pages", label: "Page list", question: "Which pages or sections do you need?" },
  both: { category: "content", label: "Who supplies the text and photos", question: "Who will supply the text and photos?" },
  text: { category: "content", label: "Who writes the text", question: "Who will write the text?" },
  images: { category: "content", label: "Who supplies the photos", question: "Who will supply the photos?" },
  deadline: { category: "deadline", label: "Finish date", question: "What date do you need this finished by?" },
  budget: { category: "budget", label: "Budget", question: "What budget range should I plan around?" },
  done: { category: "done", label: "Definition of done", question: "How will we both know the work is finished?" },
};

/** Higher means ask sooner: things that change the price or the build come first. */
export const WEIGHT: Record<Category, number> = { feature: 90, budget: 85, deadline: 80, deliverable: 78, pages: 70, content: 65, done: 60, constraint: 55, style: 45, other: 30 };

export const SAMPLES = [
  { name: "Salon website", text: "We need a website for our salon. Show our services and prices, and let people book. Keep it simple. We'll send photos. No online shop for now." },
  { name: "One vague line", text: "Build a modern website quickly." },
  { name: "Exclusions and “maybe”", text: "Need a site for our running club. No checkout at launch. Maybe add Stripe later if sales grow. Make it fast. Launch by Friday." },
  { name: "Café menu", text: "Hi! We run a small café and want a website. Show our menu, no online orders. Make updates easy. Budget is around ₹25,000 and we'd like it live by 15 March." },
];
export const SAMPLE_REPLY = "1. We want to approve each booking.\n2. Around ₹30,000.\n3. Launch by 15 March.\nSimple means a customer can ask for a slot in under a minute. Can you run our Instagram too?";
