import {
  siNextdotjs,
  siReact,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVitest,
  siZod,
  type SimpleIcon,
} from "simple-icons";

export type StackItem = {
  name: string;
  role: string;
} & ({ icon: SimpleIcon; image?: never } | { image: string; icon?: never });

/** Copy for the landing page sections that are data-driven. Plain data, server-safe. */

/** A logo is either a simple-icons glyph (drawn in its brand colour) or a supplied image. */
export const stack: readonly StackItem[] = [
  { icon: siNextdotjs, name: "Next.js 16", role: "App Router framework" },
  { icon: siReact, name: "React 19", role: "UI library" },
  { icon: siTypescript, name: "TypeScript", role: "Strict mode throughout" },
  { icon: siTailwindcss, name: "Tailwind CSS 4", role: "Design tokens and styling" },
  { image: "/logos/shadcn.svg", name: "shadcn/ui", role: "Accessible components on Base UI" },
  { icon: siZod, name: "Zod", role: "Forms and validation at every boundary" },
  { image: "/logos/gemini.svg", name: "Google Gemini", role: "Powers the sprint assistant" },
  { icon: siVitest, name: "Vitest", role: "Tests with Testing Library" },
  { icon: siVercel, name: "Vercel", role: "Hosting, previews and the AI SDK" },
];

export const reasons = [
  {
    title: "Built for one person",
    text: "No seats, roles or permissions to set up. Open it and start planning your own week.",
  },
  {
    title: "One sprint at a time",
    text: "The board shows the current sprint only, so nothing else competes for your attention.",
  },
  {
    title: "Your data stays with you",
    text: "Try it with no account. Sign in with an email link and your sprints are saved to you, on every device.",
  },
  {
    title: "An assistant when you want one",
    text: "Ask the AI assistant to scope, split and review the work, or ignore it and just use the board.",
  },
] as const;

export const faq = [
  {
    q: "Is Sprintwise free to use?",
    a: "Yes. Every screen works without an account or a payment. The sprint assistant gives you 5 free messages to try; after that you sign in with an email link, which is also free.",
  },
  {
    q: "Where is my data stored?",
    a: "Without an account, in your browser (local storage). When you sign in, your sprints and tasks are saved to your account in a database that only you can read, so they follow you across devices. Either way, the only things that go to the assistant are the messages you type to the assistant and, unless you switch it off in Settings, a short summary of your sprints and tasks so the assistant can give specific advice. Settings has a reset button that restores the example sprint, and you can delete your account and everything in it at any time.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. The layout is built from 360 pixels up. Sign in on both and the sprint you plan on your laptop appears on your phone.",
  },
  {
    q: "What powers the sprint assistant?",
    a: "Google Gemini, called through the Vercel AI SDK. Replies stream in as they are generated, and you can stop one at any time. Your messages and, if you allow it, your sprint summary go to the model provider, so do not keep anything confidential in task names.",
  },
  {
    q: "How long can a sprint be?",
    a: "Five, seven, ten or fourteen days. Pick a default in Settings and change it for any single sprint when you create it.",
  },
  {
    q: "Can I drag tasks between columns?",
    a: "Yes, that is how cards move. Drag a card to another column with a mouse or a finger (press and hold briefly on touch screens, so scrolling still works). From the keyboard, focus a card's grip, press Space, use the left and right arrow keys to pick a column, then Space to drop. Screen readers announce each step.",
  },
  {
    q: "Can I share a sprint with my team?",
    a: "Not today. Sprintwise is a personal tool, so a sprint belongs to your account alone. Sharing is on the list for later.",
  },
] as const;
