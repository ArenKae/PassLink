# Design notes

## Glow arrival (`CardGlow`, `.card-glow*` in `app/src/index.css`)

The glow images are large lossless WebPs (about 150 KB desktop, 125 KB mobile) and decode progressively, so on a slow link they used to paint as a hard horizontal edge moving down the page. `CardGlow` renders two layers that share the `.card-glow` geometry (every size and reveal variant rule applies to both):

- `.card-glow-placeholder` sits underneath and shows a tiny inline copy of the glow (data URI in the CSS, no request). It is mounted from the first paint.
- The real `.card-glow` sits on top at `opacity: 0` (`.card-glow-pending`) until its image is fully loaded and decoded, then fades in over 350 ms (`.card-glow-fading`). When the fade ends the placeholder is unmounted, so the settled DOM and pixels are exactly the single `.card-glow` of before.

Phases: `loading` (placeholder, real hidden), `fading`, `shown`, `failed`. `failed` keeps the placeholder as the glow when the real image cannot be loaded or decoded.

- The image URL is read from the computed `background-image` of the real element, so the portrait/phone breakpoint lives only in CSS (and in the matching `media` of the two `<link rel="preload">` tags in `index.html`). An `Image` created with that URL reuses the preload fetch; each glow is requested once.
- If the image is already complete when the component mounts (cached), the state goes straight to `shown` in a layout effect, before the first paint: no placeholder, no fade.
- `prefers-reduced-motion: reduce` shortens the transition to 0.01 ms instead of removing it, so `transitionend` still fires and removes the placeholder.
- The two `.card-glow-placeholder` rules must stay after the matching `.card-glow` rules: they override `background-image` at equal specificity by source order.
- If the viewport crosses the phone breakpoint after load (rotation), the other image is not preloaded and, as before, arrives progressively; the placeholder is already gone by then.

### Placeholder assets

`app/scripts/generate-glow-placeholder.py` derives both data URIs from `public/glow.webp` (40x30) and `public/glow-mobile.webp` (26x45): Lanczos downscale, lossless WebP. Lossless matters: lossy WebP at this size flattens the gradient (mean error 3 to 5 levels against under 1 for lossless). The result is about 0.9 KB base64 each and differs from the real image by at most 5 to 6 levels after the browser's bilinear upscale. Run it from `app/` (needs Pillow only) and paste the two printed `url(...)` values into `index.css` whenever the glow images or their aspect ratios change.
