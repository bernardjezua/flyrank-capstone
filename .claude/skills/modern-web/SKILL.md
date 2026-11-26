---
name: modern-web
description: Modern web development guidance for this repo. Use when building or reviewing pages, components, styling, accessibility, performance or SEO in flyrank-capstone.
---

# Modern web guidance

Apply to any UI or front-end work in this repository.

## HTML and accessibility
- Use semantic elements (`header`, `nav`, `main`, `section`, `button`, `a`) before reaching for `div`/`span`.
- Target WCAG 2.2 AA: 4.5:1 text contrast, visible focus states, full keyboard operability, labels on every form control.
- `alt` text on meaningful images; `alt=""` on decorative ones. Respect `prefers-reduced-motion`.
- One `h1` per page; headings in order.

## CSS
- Mobile-first, fluid layouts with CSS Grid and Flexbox; use `clamp()` for fluid type and spacing.
- Use CSS custom properties for design tokens (color, spacing, type scale); support `prefers-color-scheme`.
- Prefer modern CSS: container queries, `:has()`, logical properties, `@layer`, native nesting.
- Use relative units (`rem`, `em`, `%`, `dvh`) over fixed `px` for layout and text.

## JavaScript / TypeScript
- TypeScript strict; ES modules; `async/await`; no `any` without a comment explaining why.
- Prefer platform APIs (`fetch`, `URL`, `IntersectionObserver`, `<dialog>`, `popover`) over libraries.
- Server-render or statically generate by default; ship client JS only where interactivity needs it.
- Validate all external input at the boundary (e.g. with Zod); never trust client data.

## Performance (Core Web Vitals)
- Targets: LCP < 2.5s, INP < 200ms, CLS < 0.1.
- Images: modern formats (AVIF/WebP), explicit `width`/`height`, `loading="lazy"` below the fold, responsive `srcset`.
- Fonts: self-host, `font-display: swap`, subset, preload only the critical weight.
- Code-split routes, defer non-critical scripts, avoid layout shift from late-loading content.

## SEO and metadata
- Unique `<title>` and meta description per page; canonical URL; Open Graph and Twitter card tags.
- Meaningful, crawlable URLs and internal links; structured data (JSON-LD) where relevant; `sitemap.xml` and `robots.txt`.

## Security
- Set a strict Content-Security-Policy and other security headers; HTTPS only.
- Escape or sanitize anything rendered as HTML; avoid `dangerouslySetInnerHTML` / `innerHTML`.
- Keep secrets server-side; only expose intentionally public env vars.

## Quality gates
- Lint, typecheck and test before committing. Check pages with Lighthouse and axe before calling UI work done.
