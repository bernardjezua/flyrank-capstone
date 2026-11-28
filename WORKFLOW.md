# Workflow: vague prompt vs precise prompt

Same app, same baseline (`main`), two prompts. Round 1 (`round-1-vague`): "add a kanban board for my sprints", accepted as delivered. Round 2 (`round-2-precise`): a written spec with constraints, example behavior and a verify step, built plan-first with tests run until green.

## Correctness

Round 1 works but meets little of what the spec later named. A card is `{id,title,notes,column}` (`lib/board.ts:15-29`): no priority, estimate or sprint ID, title capped at 80 not 120 (`:20`), no edit, and no drag and drop; moving is two arrow buttons (`components/board/board.tsx:150-171`), so cards cannot be reordered within a column. Round 2 covers each item: schema (`lib/board/schema.ts:11-24`), dnd-kit with a keyboard sensor (`components/board/board.tsx:101`), menu moves (`components/board/card-item.tsx:151-165`), storage behind `BoardStorage` (`lib/board/types.ts:53`). My browser probes: round 2 passed 43 of 43, round 1 passed 9 of 21. Those failures are unrequested features, not defects.

## Accessibility

Round 1 was better than expected because CLAUDE.md steered it. Both rounds have no overflow at 360px, no axe violations in light or dark, errors linked by `aria-describedby`, and one polite live region (`board.tsx:76-78`, round 2 at `:296`). Round 1 also restores focus after a move (`:33-45`). Round 2 adds keyboard dragging (verified in Chrome: Space, arrows, Space), a non-drag alternative, announcements in the spec's wording, and delete confirmation with focus returning to the column (`delete-card-dialog.tsx:37`). Round 1 deletes instantly (`board.tsx:66-70`).

## Edge cases

- **Empty title:** round 1 says "Enter a task title." (`lib/board.ts:19`); round 2 says "Title is required" (`schema.ts:24`). Both keep focus on the field.
- **Empty column:** round 1 shows "No tasks." with no button (`board.tsx:106`); round 2 shows "No cards yet" plus Add (`column.tsx:109,119`).
- **Reload:** both keep order. Round 2 tests it (`tests/board/store.test.tsx:64-75`); round 1 does not, and resets corrupt storage to invented seed cards (`lib/board.ts:31-55`). Round 1 syncs across tabs (`lib/board-store.ts:29-39`); round 2 does not.

## Review effort

Round 1: 9 files, +572, one commit, 7 tests. Round 2: 27 files plus the lockfile (+1802 hand-written, +653 generated shadcn), 7 commits, 31 board tests. More to read, but each commit stands alone.

## AI mistakes caught

- Round 1 swept your unrelated `LICENSE` edit into the `feat(board)` commit (2ee2396), breaking one change per commit.
- Round 2's page was 1448px wide at 360px: hidden text in off-screen columns escaped the scroller. Unit tests missed it; `relative` fixed it (`board.tsx:233`).
- Round 2's delete returned focus to the wrong element; fixed at `board.tsx:289`.

## Time spent

| | Prompting | Review and fixing | Total |
| --- | --- | --- | --- |
| Round 1 | [__ min] | [__ min] | [__ min] |
| Round 2 | [__ min] | [__ min] | [__ min] |
