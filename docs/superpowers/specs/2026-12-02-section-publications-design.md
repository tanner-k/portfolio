# Section publications experiment

Tanner asked for individually designed interior pages, with landing cards that look like covers for those pages. He requested a separate branch so the experiment can be discarded, then chose: “I think sort of scroll normally. I would like for them to have their own cool effects.”

## Design

Keep the existing movable paper desk as the landing page. Its four navigation cards become a professional folio, a projects magazine, a research journal, and an About postcard. Their colors, typography, and visual motifs preview their destinations. The existing explicit See more links open each section; card dragging, camera movement, zoom, sidebar, pencil ink, and runner footprints retain their behavior.

Interiors use ordinary browser scrolling. Professional uses green editorial rules and outcomes; Projects uses lavender magazine spreads with real product screenshots; Research uses an ivory journal masthead and the existing paper figure; About uses warm postcard artwork and a reversible postcard face. Each has a consistent four-link navigation and a return to the desk. Full write-ups inherit their parent section’s theme.

Motion enhances visible content: small entrance reveals, gentle screenshot movement during scrolling, and an optional postcard turn. No scroll interception or hidden reading content. Reduced-motion preferences disable animation and moving imagery. Postcard controls appear only after their handler is attached. Existing card-to-page transitions continue to use native navigation.

## Content and scope

Keep all published project filtering, explicit client permission gates, draft exclusions, approved facts, URLs, legacy fragments, and metadata. Use existing public screenshots and paper figures. About artwork is a decorative mountain illustration, not a portrait. The résumé remains deferred until the updated master is approved.

This is local work on `codex/section-publication-design`, based on `837771b`. The previous design remains on `codex/portfolio-domain-links`. No deployment or branch integration is part of this experiment.

## Implementation and review

1. Add a shared publication layout, theme tokens, accessible motion, and detail-page integration.
2. Build four distinct section compositions and matching draggable overview covers.
3. Adapt structural checks to distinguish the desk from the scrolling publications, preserving substantive content and privacy assertions.
4. Run type checking, tests, production build and generated-link checks. Review desktop/mobile layouts, navigation, postcard state, and desk interactions in the native browser.
5. Leave PORT-63 for Tanner’s visual review. Implementation and verification are tracked by PORT-60 through PORT-62 under PORT-59.
