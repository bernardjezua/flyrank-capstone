"use client";

import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";

import { COLUMN_TOP, StatusDot } from "@/components/status";
import { Button } from "@/components/ui/button";
import {
  nextStatus,
  STATUS_LABEL,
  STATUSES,
  type Status,
} from "@/lib/sprint-data";
import { cn } from "@/lib/utils";

type Card = { id: string; title: string; status: Status };

const START: Card[] = [
  { id: "a", title: "Import last sprint's leftovers", status: "backlog" },
  { id: "b", title: "Plan the retro", status: "todo" },
  { id: "c", title: "Draft the demo script", status: "todo" },
  { id: "d", title: "Write the sprint goal", status: "progress" },
  { id: "e", title: "Review board column spacing", status: "review" },
  { id: "f", title: "Draft onboarding copy", status: "done" },
  { id: "g", title: "Wire up the chat route", status: "done" },
];

/**
 * A playable copy of the board for the landing page. State lives in this
 * component only: nothing is saved, so visitors can poke at it freely.
 */
export function LiveBoardDemo() {
  const [cards, setCards] = useState(START);
  const [announcement, setAnnouncement] = useState("");

  const done = cards.filter((c) => c.status === "done").length;
  const percent = Math.round((done / cards.length) * 100);

  function move(card: Card, status: Status) {
    setCards((all) => all.map((c) => (c.id === card.id ? { ...c, status } : c)));
    setAnnouncement(`Moved “${card.title}” to ${STATUS_LABEL[status]}`);
  }

  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline bg-muted px-4 py-3">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-3 rounded-full bg-destructive" />
          <span className="size-3 rounded-full bg-status-progress" />
          <span className="size-3 rounded-full bg-status-done" />
        </span>
        <span className="text-sm font-semibold">Example sprint · live demo</span>
        <span className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Move a card with the arrows
          </span>
          <span className="text-sm font-semibold tabular-nums">
            {done} of {cards.length} done
          </span>
          <span
            role="progressbar"
            aria-label="Demo progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="hidden h-2 w-24 overflow-hidden rounded-full bg-secondary sm:block"
          >
            <span
              className="block h-full rounded-full bg-status-done transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Reset the demo"
            onClick={() => {
              setCards(START);
              setAnnouncement("Demo reset");
            }}
          >
            <RotateCcw aria-hidden />
          </Button>
        </span>
      </figcaption>

      <div
        role="region"
        aria-label="Demo board columns"
        tabIndex={0}
        className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto p-3 sm:p-4 lg:grid lg:grid-cols-5 lg:overflow-visible"
      >
        {STATUSES.map((status) => {
          const inColumn = cards.filter((c) => c.status === status);
          return (
            <div
              key={status}
              className={cn(
                "flex min-h-72 w-64 shrink-0 snap-start flex-col gap-3 rounded-2xl border-t-4 bg-muted p-3 lg:w-auto",
                COLUMN_TOP[status],
              )}
            >
              <p className="flex items-center gap-2 px-1 font-semibold">
                <StatusDot status={status} />
                {STATUS_LABEL[status]}
                <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">
                  {inColumn.length}
                </span>
              </p>
              <ul className="flex flex-col gap-2">
                {inColumn.map((card) => {
                  const prev = nextStatus(card.status, -1);
                  const next = nextStatus(card.status, 1);
                  return (
                    <li
                      key={card.id}
                      className="flex flex-col gap-2 rounded-xl border border-hairline bg-card p-3 text-sm shadow-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-300"
                    >
                      <span className="break-words">{card.title}</span>
                      <span className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          disabled={!prev}
                          onClick={() => prev && move(card, prev)}
                          aria-label={
                            prev ? `Move “${card.title}” to ${STATUS_LABEL[prev]}` : "Already first column"
                          }
                        >
                          <ArrowLeft aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          disabled={!next}
                          onClick={() => next && move(card, next)}
                          aria-label={
                            next ? `Move “${card.title}” to ${STATUS_LABEL[next]}` : "Already last column"
                          }
                        >
                          <ArrowRight aria-hidden />
                        </Button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </figure>
  );
}
