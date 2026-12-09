# Fieldnotes — Design direction

Clean & modern. A light foundation with balanced visual energy. These resolved tokens are the source of truth for the preview and implementation.

## Project brief

Website · Build understanding. Introduce the subject, then group the details into readable sections with a clear path to explore.

## Tokens

```yaml
schema_version: 1
project: "Fieldnotes"
style: "Clean & modern"
brief:
  placement: "website"
  outcome: "explain"
  headline: "Tanner Kunz: AI Engineer"
choices:
  appearance: "light"
  energy: "balanced"
  palette: "harmony"
  typography: "natural-literary"
  spacing: "spacious"
  shape: "crisp"
  separation: "raised"
  layout: "expressive"
  imagery: "illustration"
  finish: "tactile-linen"
  motion: "lively"
harmony:
  anchor: "#5d7c9b"
  recipe: "triadic"
  variation: "balanced"
colors:
  background: "#f2f5f9"
  surface: "#edf1f6"
  card: "#fafcfd"
  text: "#1a1d20"
  muted: "#56595d"
  primary: "#52708f"
  on_primary: "#ffffff"
  secondary: "#755358"
  border: "#898b8e"
  focus: "#52708f"
  brand: "#5d7c9b"
  tertiary: "#4f5a43"
typography:
  heading_family: "Lora"
  body_family: "Source Sans 3"
  heading_size: 44px
  body_size: 16px
  line_height: 1.65
  heading_weight: 500
spacing:
  section: 64px
  card_padding: 32px
  list_gap: 32px
shape:
  card_radius: 0px
  button_radius: 0px
  input_radius: 0px
separation:
  kind: raised
  border_width: 0px
  shadow: "0 8px 28px #1d2a2412"
layout:
  kind: expressive
  offset: 40px
  single_column_below: 760px
imagery: illustration
finish:
  id: tactile-linen
  kind: linen
  family: tactile
  opacity: 0.068
  strength: 20
  scale: 120
  tint: accent
  coverage: all
  color: "#52708f"
motion:
  kind: lively
  duration: 240ms
  translate: 4px
```

## Color and typography

Use background for the page, surface for secondary regions, and card for card surfaces. The selected separation treatment determines whether cards share the page color or use a distinct tone. Use text for primary content, muted for supporting copy, primary for actions, and onPrimary for action labels. Use secondary as a supporting accent. Use tertiary as an additional accent.

The brand swatch preserves #5d7c9b. The primary UI color is derived as #52708f for the selected palette and its surfaces.

Headings use Lora at 44px and weight 500. Body copy uses Source Sans 3 at 16px with 1.65 line height. Use the CSS fallback stacks when a web font is unavailable.

## Structure and interaction

Cards use a 0 8px 28px #1d2a2412 shadow, with 0px borders. This card treatment does not remove visible boundaries from text fields or focus indicators. Inputs retain a 1px boundary; keyboard focus uses a 3px focus ring with a 3px offset.

Use a bold staggered composition with a 40px offset and a clear dominant focal point. Below 760px, use a single column and remove decorative offsets. Keep document reading order intact. Sections use 64px gaps; cards use 32px padding; repeated items use 32px gaps. Card, button, and input radii are 0px, 0px, and 0px.

## Visual direction

Use simple illustrations with a consistent stroke, shape language, and the resolved palette. Give informative illustrations useful accessible descriptions.

Apply woven linen across the full surface at 20% strength and 120% scale, using the accent tint (#52708f). Apply the resolved opacity of 0.068 to the decorative layer. Keep the layer behind content and make it non-interactive. Keep text and controls fully opaque.

## Motion and accessibility

Use 240ms transitions and a maximum 4px translation for interactive feedback. Honor prefers-reduced-motion by setting duration and translation to zero. Keep controls keyboard operable, label inputs visibly, and announce validation errors. Disabled, hover, active, error, and focus states must remain distinguishable.

The base color pairs for normal text and button labels meet 4.5:1 contrast. Recheck contrast over the texture and imagery at the sizes where the design will be used.

## Choice provenance

- appearance: light (explicit choice)
- energy: balanced (explicit choice)
- palette: harmony (explicit choice)
- typography: natural-literary (explicit choice)
- spacing: spacious (explicit choice)
- shape: crisp (explicit choice)
- separation: raised (explicit choice)
- layout: expressive (explicit choice)
- imagery: illustration (explicit choice)
- finish: tactile-linen (explicit choice)
- motion: lively (explicit choice)
