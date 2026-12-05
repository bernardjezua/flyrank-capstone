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
- WAVE (WebAIM's browser extension) on 8 pages of the deployed site, at desktop width.
- Keyboard-only pass through the primary flow, chat included.

## WAVE results

WAVE is WebAIM's browser extension. It reports errors, contrast errors and alerts, and it also shows the page structure and ARIA. It was run on 8 pages of the deployed site (production, desktop width).

| Page | Errors | Contrast errors | Alerts | AIM score |
| --- | --- | --- | --- | --- |
| Home (`/`) | 0 | 0 | 8 | 9.8 |
| Board (`/board`) | 1 | 0 | 9 | 9.8 |
| Sprint details (`/sprints/[id]`) | 1 | 0 | 11 | 9.8 |
| Assistant (`/chat`) | 1 | 0 | 4 | 9.9 |
| Settings, Preferences (`/settings`) | 0 | 0 | 3 | 10 |
| Health (`/health`) | 0 | 0 | 1 | 10 |
| Sign in (`/login`) | 0 | 3 | 3 | 8.8 |
| Sign up (`/signup`) | 0 | 3 | 3 | 8.8 |

The screenshots are in [docs/audit/wave/](docs/audit/wave/): [Home](docs/audit/wave/wave-home.png), [Board](docs/audit/wave/wave-board.png), [Sprint details](docs/audit/wave/wave-sprint-details.png), [Assistant](docs/audit/wave/wave-chat.png), [Settings](docs/audit/wave/wave-settings.png), [Health](docs/audit/wave/wave-health.png), [Sign in](docs/audit/wave/wave-login.png), [Sign up](docs/audit/wave/wave-signup.png).

What WAVE found, and what was done:

1. **Sign in and sign up scored lowest (8.8), with 3 contrast errors each.** The sign-in button stacks four text layers in one place (idle, sending, sent, try again) and hides the three that are not showing with `opacity: 0`. WAVE read that invisible white text on the navy button as very low contrast, three times per page. The hidden layers are now also `visibility: hidden` ([components/ui/stateful-button.tsx](components/ui/stateful-button.tsx)), so they are not read at all, and the fade animation is unchanged. The grey line under the panel heading is now full-strength white too, instead of 85% white, so it does not depend on how a tool reads a partly transparent colour. The real contrast of the visible text was already 10.7 to 1.
2. **Missing form label (1 error each on the board, sprint details and assistant pages).** On the board the cause is the custom dropdown (Base UI), which adds a hidden input that carries its value into a form. Screen readers skip it, but WAVE still looks for its label. The hidden input now gets the same label as the visible dropdown (`Column` on the board, `Length` on the new-sprint form), set in [components/ui/select.tsx](components/ui/select.tsx). On the sprint details and assistant pages I could not reproduce the error: a scan of every form control on both pages found none without a label (the assistant's message box is labelled), so those two remain as known issues.
3. **Alerts** (1 to 11 per page) are WAVE's "check this by hand" items, not failures: long alt text on the hero photo, bold labels that look like headings, repeated link targets (the nav link and the button that point to the same page), and the `noscript` element. They were looked at and left as they are.

These are the final WAVE results. The two missing form label errors on the sprint details and assistant pages are the only errors left. I could not tie either to a form control in the code, so they are recorded here as known issues.

## AI-specific accessibility

Checked in the code:

- **Streamed output is announced politely.** The chat has an `aria-live="polite"` status region ([components/chat/chat.tsx](components/chat/chat.tsx)).
- **Stop is keyboard-reachable.** The Stop button is a real `<button>` with the accessible name "Stop generating", and a stopped response shows a visible "Stopped" message.
- Other state changes (board, settings form, landing demo) have `aria-live` status regions too.

## Areas covered

Landmarks, labels, focus states, contrast, alt text, image sizing, layout shift and JS size. The design tokens in `app/globals.css` are contrast-checked at 4.5:1 for text and 3:1 for UI borders and the focus ring.

## Result

All four Lighthouse categories are at 98 or above on mobile, which clears the 90 target. Accessibility is 100. WAVE found 0 errors on 5 of 8 pages, a missing form label on 3 pages, and 3 contrast errors each on sign in and sign up. The contrast errors and the board's label error were fixed in code. The label errors on the sprint details and assistant pages remain as known issues.
