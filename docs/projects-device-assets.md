# Reusable project devices

The hardware images contain no app interface. `ProjectDevice.astro` layers a separate HTML screen over each empty display, so changing screen content does not require image generation.

## Replace a screenshot

```astro
<ProjectScreen
  device="laptop"
  src="/images/projects/all-around-foods/planner.jpg"
  alt="The weekly meal planner."
  width={1664}
  height={835}
/>
```

Use `device="phone"` for a phone screenshot. Change `src`, `alt`, `width`, and `height` to match the new image. Both devices preserve image proportions. The default `fit="cover"` and `position="top left"` fill the screen with a crop; use `fit="contain"` to show the entire image, or change `position` to adjust the crop. A full-size image link can wrap the component, as it does on the Projects page.

For HTML interface previews, import `ProjectDevice` and put the UI inside its default slot:

```astro
<ProjectDevice device="phone">
  <div class="app-preview">Your interface</div>
</ProjectDevice>
```

Give the slotted UI `height: 100%`. The phone camera pill belongs to the frame; the status bar and home indicator belong to the screen content. The Floor Coach placeholder is an example. All frame images are decorative; screenshot alt text or the preview's accessible label describes the content.

## Assets and calibration

- `public/images/projects/devices/laptop-silver.png` — 1586 × 992, transparent PNG. Screen aperture: x153, y56, width1281, height761.
- `public/images/projects/devices/phone-graphite.png` — 887 × 1774, transparent PNG. Screen aperture: x57, y47, width773, height1680, rounded corners.

These original assets were generated with the built-in image-generation tool on 2026-12-04. Their alpha channels are preserved. `ProjectDevice.astro` converts the aperture measurements to percentages. If a shell is replaced, update those measurements to match. Current source files total about 1.5 MB and are reused across the page.

## Generation prompts

### Laptop

Use case: product-mockup. Create a high-quality photorealistic reusable laptop mockup shell for a portfolio website, transparent PNG background. A single elegant unbranded silver aluminum laptop, opened and viewed EXACTLY straight-on, centered and horizontally symmetric, no yaw, no roll, no perspective skew on the screen. Screen plane is perfectly rectangular with horizontal and vertical edges, approximately 16:10 aspect ratio. Thin black bezel, tiny centered webcam in top bezel, fine metal rim, realistic machined aluminum highlights. Below the display, a slim visible keyboard deck in slight top perspective (dark keyboard keys visible), a front lip, centered trackpad and small lid-opening indentation; keep the base shallow so the display is the focus. Display must be empty uniform pure black, no UI, no wallpaper, no text, no logos, no reflections across the display: this blank rectangle will be covered with a separate HTML screenshot. Realistic soft studio lighting only on the hardware. Isolated product cutout on actual transparency; no floor/background, no cast shadow beyond a very close subtle contact shadow. Wide landscape composition, minimal 3% transparent padding around entire laptop, all device edges intact. Precisely front-facing for easy CSS screen replacement. Output one laptop only.

### Phone

Use case: product-mockup. Create a high-quality photorealistic reusable smartphone mockup shell for a portfolio website, transparent PNG background. A single elegant modern unbranded dark graphite titanium phone viewed EXACTLY front-on, portrait orientation, centered, perfectly symmetric: no yaw, roll, tilt or perspective skew. Large edge-to-edge screen with rounded corners, very fine black bezel and beautifully machined metallic outer rim with realistic narrow edge highlights, visible slender side buttons. Screen is a perfectly straight portrait rectangle with rounded corners, approximately 9:19.5 aspect ratio. Screen must be entirely empty uniform pure black, NO dynamic island, NO notch, NO camera hole, NO status bar, NO home indicator, NO reflection on screen, NO UI, NO text, NO logo: all screen content and camera pill will be overlaid separately in HTML. Subtle camera/speaker detail may be in top metal rim only. Premium realistic studio product photography lighting on hardware only. Isolated cutout on actual transparency, no floor/background, no props, no cast shadow beyond the silhouette. Tall portrait composition with minimal 3% transparent padding around entire phone, all device edges intact. Output one phone only.
