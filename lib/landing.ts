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
    text: "There is no account to create. Sprints and tasks are saved in your browser.",
  },
  {
    title: "An assistant when you want one",
    text: "Ask the AI assistant to scope, split and review the work, or ignore it and just use the board.",
  },
] as const;

export const faq = [
  {
    q: "Is Sprintwise free to use?",
    a: "Yes. Every screen works without an account or a payment, including the sprint assistant demo.",
  },
  {
    q: "Where is my data stored?",
    a: "In your browser, using local storage. The only things that leave it are the messages you type to the assistant and, unless you switch it off in Settings, a short summary of your sprints and tasks so the assistant can give specific advice. Clearing site data erases your sprints, and Settings has a reset button that restores the example sprint.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. The layout is built from 360 pixels up. Your data lives in one browser on one device, so a sprint planned on your laptop will not appear on your phone.",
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
    a: "Not yet. Each card has arrow buttons that move it one column left or right, and they work from the keyboard and with screen readers.",
  },
  {
    q: "Can I share a sprint with my team?",
    a: "Not today. Sprintwise is a personal tool, so a sprint lives in your own browser. Sharing would need accounts and a database, which is on the list for later.",
  },
] as const;
