# Portfolio

Static site. Astro + Tailwind 4, no client framework.

## Commands

| Command | What |
|---|---|
| `npm run dev -- --background` | Background dev server on :4321 |
| `npm run astro -- dev stop` | Stop the background dev server |
| `npm run check` | Astro and TypeScript diagnostics |
| `npm test` | Markdown paths and isolated client-publication regression tests |
| `npm run build` | Static build to `dist/` |
| `npm run preview` | Serve the built output |

## Adding content

Add project entries to `src/content/projects/` as Markdown with a `kind` of
`client`, `case-study`, `product`, or `research`. Approved client entries appear
under Professional, products under Projects, and independent case studies and
research projects under Research. Detail pages use `/work/<slug>/`. The build
validates frontmatter against the schema in `src/content.config.ts`.

**Client work:** add a `client` block with `sector`, `outcome`, and `permission`.
Permission defaults to `pending` and also accepts `denied` or `granted`. Only
`granted` entries get a detail page or appear in public project lists.

Put approved client assets under `public/images/clients/<project-id>/`, using
the ID of a granted client with a top-level Markdown file. Each item directly
inside `public/images/clients/` must be a directory for a granted client entry.
Astro publishes `public/` wholesale. Keep confidential drafts and unapproved
assets outside this public repository. Revoking permission applies to future
builds. Previous deployments and Git history retain prior material.

Add posts to `src/content/posts/` as Markdown. Published posts appear under
Research, with detail pages at `/writing/<slug>/`. Set `draft: true` to exclude
a post from the Research listing and its detail route.

The filename becomes the URL slug. The former `/work/`, `/client-work/`, and
`/writing/` indexes redirect to Projects, Professional, and Research, respectively.

## Design tokens

All colors live as CSS custom properties at the top of `src/styles/global.css`,
with a dark-mode block right below. Change them there, not in components.
Tailwind utilities (`bg-bg`, `text-ink`, `border-line`, `text-accent`) map to them.

## The three motion effects

1. **Scroll reveal** — add `class="reveal"` to any element. Pure CSS
   (`animation-timeline: view()`), runs off the main thread. Firefox doesn't
   support it, so the rule is wrapped in `@supports` and those visitors just see
   the content with no fade. Nothing breaks.
2. **Cursor glow** — add `class="cursor-glow"` to a `relative overflow-hidden`
   container. The listener lives in `src/layouts/Base.astro`.
3. **Marquee** — `src/components/Marquee.astro`. Pads short lists so a single
   project still fills the width; delete the padding once there are 6+ projects.

All three are off under `prefers-reduced-motion: reduce`.

## Design system

Palette **Harvest**, type **Cabinet Grotesk + Archivo**. Both live in `:root`
in `src/styles/global.css` — change them there, never in a component.

Colours are `light-dark(light, dark)`, so one declaration covers both modes.

| Token | Job |
|---|---|
| `bg` / `surface` / `surface-alt` | Three background depths: page, cards, tinted bands |
| `ink` / `ink-muted` / `line` | Text and structure |
| `primary` / `primary-soft` | Walnut + its tint — CTAs, links, panels |
| `secondary` / `secondary-soft` | Olive + its tint — tags, labels, marquee |

Use the Tailwind utilities (`bg-surface-alt`, `text-primary`,
`bg-secondary-soft`), not raw hex.

The display metrics (`--display-weight`, `--display-tracking`,
`--display-leading`) are tuned to Cabinet Grotesk. Swapping the face without
revisiting them will look wrong.

## Fonts

- **Archivo** (body) from Google Fonts
- **Cabinet Grotesk** (display) from **Fontshare** — a second `<link>` in
  `Base.astro`, free for commercial use under the ITF Free Font License

## Light / dark

`ModeToggle.astro` in the nav cycles system → light → dark and persists the
choice. It sets `color-scheme` on `<html>`; `light-dark()` reads from that, so
there is no second set of rules to maintain.

## Gotchas

- `prose-measure` caps line length at 34rem. Body text should stay inside it.
- The marquee is `aria-hidden` on purpose — it duplicates links that already
  exist on the page, so screen readers skip it.
- Search the repo for `TODO` before publishing. The copy is placeholder.

## Build validation and deployment

The GitHub Actions workflow checks pull requests and pushes to `main`. It runs
`npm run check`, `npm test`, then validates generated links and metadata for both
a root-domain build and the configured GitHub Pages build. Deployment depends
on every check passing and only runs from `main`.

To check production output locally after `npm run build`:

```sh
python3 tests/check-build.py --base /portfolio --site https://tanner-k.github.io
python3 tests/check-metadata.py --base /portfolio --site https://tanner-k.github.io
```

`astro.config.mjs` keeps the current `https://tanner-k.github.io/portfolio`
location. Change `site` and `base` together when moving it. Internal component
links use `sitePath()`; Markdown root-relative URLs receive the configured base
during rendering. Keep content URLs independent of `/portfolio`.

The sitemap and share-image URLs follow the configured site and base. On the
current project URL, `robots.txt` is emitted at `/portfolio/robots.txt`; it does
not configure the host-root `/robots.txt`. Each page also links to the sitemap.
The default 1200×630 share card is `public/social-card.png`, with editable artwork
in `src/assets/social-card.svg`.
