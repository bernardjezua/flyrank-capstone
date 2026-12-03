# Accessibility Audit for Sprintwise

Accessibility and performance audit of Sprintwise (Lighthouse, mobile preset).

## Scores

| Category | Before (staging) | After (production) |
| --- | --- | --- |
| Performance | 80 | 98 |
| Accessibility | 98 | 100 |
| Best Practices | 98 | 100 |
| SEO | 100 | 100 |
| Agentic Browsing | 2/2 | 2/2 |

Both runs are PageSpeed Insights (Lighthouse), mobile, on Dec 4, 2026. Before is `staging-sprint-wise.vercel.app`, after is `sprint-wise.vercel.app`.

### Before

![PageSpeed Insights mobile report for staging: Performance 80, Accessibility 98, Best Practices 98, SEO 100, Agentic Browsing 2/2](docs/audit/lighthouse-before.png)

### After

![PageSpeed Insights mobile report for production: Performance 98, Accessibility 100, Best Practices 100, SEO 100, Agentic Browsing 2/2](docs/audit/lighthouse-after.png)

## Method

- Lighthouse, mobile preset, against the deployed preview.
- WAVE on the key pages.
- Keyboard-only pass through the primary flow, chat included.

## AI-specific accessibility

Checked in the code:

- **Streamed output is announced politely.** The chat has an `aria-live="polite"` status region ([components/chat/chat.tsx](components/chat/chat.tsx)).
- **Stop is keyboard-reachable.** The Stop button is a real `<button>` with the accessible name "Stop generating", and a stopped response shows a visible "Stopped" message.
- Other state changes (board, settings form, landing demo) have `aria-live` status regions too.

## Areas covered

Landmarks, labels, focus states, contrast, alt text, image sizing, layout shift and JS size. The design tokens in `app/globals.css` are contrast-checked at 4.5:1 for text and 3:1 for UI borders and the focus ring.

## Result

All four Lighthouse categories are at 98 or above on mobile, which clears the 90 target. Accessibility is 100.
