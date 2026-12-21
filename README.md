# Takahashi Limousine

**Ultra-luxury cinematic website** — private chauffeured transportation across the US.
A project of **Takahashi Auto Group INC · US DOT 4404375**.

Rebranded and rebuilt from `tkrides.com`. Single-page experience with legal sub-pages.

## Design system — "Black Velvet & Smoked Bronze"

70 / 20 / 10 ratio (deep canvas / silk-ash typography / bronze accents), with a modern
**glassmorphism + specular shine** layer on cards, menus and buttons:

| Token | Value | Role |
| --- | --- | --- |
| `--canvas` | `#09090B` | Black Velvet primary canvas |
| `--surface` | `#151412` | Smoked Espresso elevated surfaces |
| `--brz` / `--brz-hi` | `#A98761` / `#C4A279` | Smoked Bronze accent / hover |
| `--silk` | `#F3EFE6` | Raw Silk primary text |
| `--ash` | `#9B958C` | Warm Ash secondary text |
| `--hair` | `rgba(169,135,97,.22)` | Hairline borders |

- **Type:** Cormorant Garamond (display) + Inter (UI/body), via Google Fonts.
- **Glass:** `backdrop-filter: saturate(150%) blur(18px)` + inner top-edge highlight + hairline bronze border.
- **Shine:** diagonal specular sweep (`--sheen`) on button/card/pill hover, cursor-following warm spotlight on glass cards.
- **Texture:** SVG film-grain overlay at `opacity: 0.025` (matte obsidian).
- **Logo:** bespoke `TL` architectural monogram in a razor-thin crest — `assets/img/logo.svg`
  (header, footer, preloader, favicon), rendered in Smoked Bronze + Raw Silk.

## Features

- 1.2 s preloader: `TL` monogram draws itself via SVG stroke animation, curtain parts
- Sticky header — transparent over hero → frosted Black Velvet glass on scroll
- Hero with Ken Burns + parallax, staggered mask reveals, trust strip
- **9-vehicle filterable fleet** → slide-over detail drawer (specs, ideal-use chips, one-tap
  `Call (619) 839-7765` + quick callback form)
- 6 services, 3-step process, filterable **gallery** with lightbox
- FAQ accordion with contextual CTA, final CTA panel, full footer
- **Quote modal** (4-field trip + contact, instant confirmation state)
- **Mobile sticky concierge bar** (Call 24/7 · Quick Quote) + glass fullscreen menu
- Single phone standard: **(619) 839-7765** everywhere · `booking@tkrides.com` in footer only
- `prefers-reduced-motion` respected · WCAG-conscious contrast · keyboard/ESC/focus handling

## Commands

```bash
npm install        # dev deps (jsdom, verification only)
npm run build      # = npm run verify → 91-check production verification
npm run serve      # local preview at http://localhost:4173
node scripts/shoot.mjs   # optional: CDP screenshots + console/network health (needs Chrome)
```

### Verification (`scripts/verify.mjs`)

1. Brand-migration audit — zero legacy "TK Rides" copy, single standardized phone number
2. Content completeness — 6 services · 9 vehicles · 3 steps · 4 FAQs · DOT/legal tokens
3. Asset integrity — every local link/image resolves, alt text, CSS vars, no duplicate ids
4. Local HTTP smoke test — all routes return 200
5. jsdom runtime — zero console errors + every interactive state
   (fleet filters, drawer, callback form, quote modal, FAQ, gallery, lightbox, mobile menu/bar)

`scripts/shoot.mjs` adds a real-Chrome pass: screenshots at 1440/768/375 with in-frame state
stamps, hit-test checks (invisible-overlay detection), console-error and HTTP ≥400 monitoring.

## Structure

```
index.html · privacy.html · terms.html
assets/css/styles.css        # design system + components (tokens at :root)
assets/js/data.js            # fleet + gallery data
assets/js/main.js            # interaction engine (zero dependencies)
assets/img/                  # logo.svg · favicon.svg · 21 photographs
scripts/verify.mjs · serve.mjs · shoot.mjs
```

## Deployment

- **GitHub:** `takahashi-limo` → main branch auto-deploys
- **Vercel:** production project linked to the GitHub repo (`npm run build` gates each deploy)
