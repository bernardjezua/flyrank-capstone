import Link from "next/link";

const screens = [
  { href: "/board", title: "Board", text: "Move tasks through the sprint." },
  { href: "/sprints", title: "Sprints", text: "Browse every sprint." },
  { href: "/sprints/new", title: "New sprint", text: "Plan the next one." },
  { href: "/chat", title: "Sprint coach", text: "Chat with an AI about your sprint." },
  { href: "/settings", title: "Settings", text: "Tune your preferences." },
  { href: "/health", title: "Health check", text: "Verify the deployment." },
] as const;

export default function Home() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex max-w-prose flex-col gap-4">
        <h1 className="text-4xl font-bold">Track every sprint, calmly.</h1>
        <p className="text-lg text-muted-foreground">
          Sprintwise keeps your work sprints in one place. Pick a screen to get
          started.
        </p>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {screens.map(({ href, title, text }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full flex-col gap-1 rounded-lg border border-border bg-card p-4 text-card-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <span className="font-semibold">{title}</span>
              <span className="text-sm text-muted-foreground">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
