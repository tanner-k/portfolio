# Projects screen showcase

The Projects index becomes a clean product showcase inspired by the spacing and progression of the Paste reference: https://recent.design/i/7s9nhu5-paste.

Tanner selected four projects: Stories Restored, All Around Foods, Onigiri, and the exercise app in `plan-method` (named Floor Coach in its README). He explicitly allows placeholders for the latter two while the design takes shape, and requested app icons in the opening.

## Composition

- Bright neutral canvas, generous whitespace, a restrained sans-serif hierarchy, and thin dividers. Color comes from app icons, screenshots, and lightly tinted presentation surfaces.
- Compact introduction followed by an orderly composition of several real app screens and two identified interface placeholders. A row of app icons/names links to each product section.
- Stories Restored: large laptop presentation and a focused album-page restoration example.
- All Around Foods: large planner presentation and import/cook-mode feature views.
- Onigiri: a desktop planning interface stand-in based on its documented views, clearly labeled as a placeholder.
- Floor Coach: a dark phone interface stand-in based on its documented Today/session/weekly-plan views, clearly labeled as a placeholder.
- Original product write-ups, status, technologies, and valid external links remain available. Do not invent deployment URLs, outcomes, users, or measurements for the added projects.

## Behavior and boundaries

Use ordinary scrolling, native section links, and existing modest publication reveal effects. Content remains available without JavaScript or motion. Device frames are CSS; only genuine mobile captures may be presented as screenshots on phones. Placeholder illustrations are noninteractive and have accessible captions. Use real app icons where source assets exist and simple name-based marks otherwise.

2026-12-04 refinement: Tanner requested subtle scroll movement on the opening screens and icons. Reuse the existing bounded publication parallax value from a stationary stage, applying differing vertical offsets to the screen layers and a small independent counter-drift to their icons. Keep all horizontal positions, section links, captions and content stable. Phone motion uses 16% of desktop travel (less than 6px combined per icon), and reduced-motion preferences retain the static composition.

Keep the shared layout, navigation, publication gates, other sections, and detail URLs. Add page-scoped presentation CSS and small presentational components. Do not add dependencies. New draft projects remain local index content with no generated case-study routes. Keep published product data flowing through `getPublishedProjects()`.

## Verification

Run the existing publication/privacy fixtures, runtime tests, Astro diagnostics, production build, local-link checks, and metadata checks. Inspect the actual page at desktop and mobile widths, section jumps, source-image and detail links, placeholder labels, image loading, and overflow. The source design workspace remains untouched. This is a local design iteration, with visual approval still open in PORT-63.
# Device refinement — 2026-12-04

Tanner requested stronger but still smooth scroll movement and more realistic, reusable laptop and phone assets. Use generated, front-facing transparent hardware shells with separate HTML screen layers. A shared `ProjectDevice` component owns the shell and calibrated screen aperture; its slot accepts a screenshot or the current placeholder interface. `ProjectScreen` continues accepting `src`, `alt`, and intrinsic dimensions, with laptop and phone variants. Keep screenshots proportional, with adjustable crop positioning, and retain their existing full-size links. Device shells are decorative and carry no app UI.

Increase the existing desktop motion scale from 1 to 1.65 and phone scale from 0.16 to 0.28. Retain the stationary measurement container, scroll-synchronized RAF, and reduced-motion behavior. Check hero composition and the larger device presentations on desktop and mobile, image loading, screen alignment, links, and build output. Keep the work local and uncommitted for visual iteration.
