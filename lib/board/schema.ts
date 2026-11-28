import { z } from "zod";

import {
  PRIORITIES,
  type BoardState,
  type Card,
  type CardInput,
  type ColumnId,
} from "./types";

const TITLE_MAX = 120;
const DESCRIPTION_MAX = 1000;
const SPRINT_ID_MAX = 20;
const ESTIMATE_MAX = 100;

/**
 * Shape of the add/edit form. Every field is a string because that is what
 * form controls produce; `toCardInput` converts to the domain type.
 */
export const cardFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(TITLE_MAX, `Title must be ${TITLE_MAX} characters or fewer`),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX,
      `Description must be ${DESCRIPTION_MAX} characters or fewer`,
    ),
  priority: z.enum(PRIORITIES),
  estimate: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || (/^\d+$/.test(value) && Number(value) <= ESTIMATE_MAX),
      `Estimate must be a whole number from 0 to ${ESTIMATE_MAX}`,
    ),
  sprintId: z
    .string()
    .trim()
    .min(1, "Sprint ID is required")
    .max(SPRINT_ID_MAX, `Sprint ID must be ${SPRINT_ID_MAX} characters or fewer`),
});

export type CardFormValues = z.infer<typeof cardFormSchema>;

export function toCardInput(values: CardFormValues): CardInput {
  return {
    title: values.title,
    description: values.description === "" ? undefined : values.description,
    priority: values.priority,
    estimate: values.estimate === "" ? undefined : Number(values.estimate),
    sprintId: values.sprintId,
  };
}

export function toFormValues(card: CardInput): CardFormValues {
  return {
    title: card.title,
    description: card.description ?? "",
    priority: card.priority,
    estimate: card.estimate === undefined ? "" : String(card.estimate),
    sprintId: card.sprintId,
  };
}

const storedCardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(TITLE_MAX),
  description: z.string().max(DESCRIPTION_MAX).optional(),
  priority: z.enum(PRIORITIES),
  estimate: z.number().int().min(0).max(ESTIMATE_MAX).optional(),
  sprintId: z.string().min(1).max(SPRINT_ID_MAX),
}) satisfies z.ZodType<Card>;

const columnOrderSchema = z.array(z.string());

/**
 * Validates data read from storage. Besides the shape, it checks that `order`
 * and `cards` agree: every id is known, none is listed twice, none is missing.
 */
export const boardStateSchema = z
  .object({
    cards: z.record(z.string(), storedCardSchema),
    order: z.object({
      backlog: columnOrderSchema,
      todo: columnOrderSchema,
      "in-progress": columnOrderSchema,
      review: columnOrderSchema,
      done: columnOrderSchema,
    } satisfies Record<ColumnId, typeof columnOrderSchema>),
  })
  .refine(
    (state) => {
      const listed = Object.values(state.order).flat();
      const known = Object.keys(state.cards);
      return (
        new Set(listed).size === listed.length &&
        listed.length === known.length &&
        listed.every((id) => id in state.cards)
      );
    },
    { message: "Column order does not match the stored cards" },
  ) satisfies z.ZodType<BoardState>;
