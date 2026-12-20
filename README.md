# لوحة إماد — Imad's work dashboard

A single-page installable web app (PWA) that shows today's numbers for each project, what is
waiting on Imad, and quick links. Arabic, RTL, phone-first, and it keeps the last numbers when
the device is offline.

Live: https://alharamcode-ctrl.github.io/imad-dashboard/

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app (markup, styles, script). No build step, no dependencies. |
| `stats.json` | The data. This is the only file that changes day to day. |
| `manifest.webmanifest` | Makes it installable (name, icons, standalone display, RTL). |
| `sw.js` | Service worker: caches the app shell, serves `stats.json` network-first with the cached copy offline. |
| `icon-192.png`, `icon-512.png` | App icons. |

## This repository is public

The site and every file in it, `stats.json` included, can be read by anyone with the link, and
the repository is public too. So `stats.json` may contain only figures that are already visible
on the platforms themselves (public view counts, followers, subscribers, published article
counts, published book titles) and a neutral "waiting on you" list.

Anything that is not already on the platform itself stays out of it, and so does anything
private: money and spending, purchase timing, account status, unfinished work, and decisions
that are still open.

## How the data works

`index.html` fetches `./stats.json` on load (and on the refresh button). The last good copy is
kept in `localStorage`, so the app opens with the last numbers when offline and shows a banner
saying so. Nothing needs a login or an API key.

### `stats.json` schema

```json
{
  "updatedAt": "2026-12-19T21:50:00+00:00",   // ISO time of the data, required
  "updatedLabel": "19 دجنبر 2026 · 22:50",     // what the app prints at the bottom
  "greeting": "ها الأرقام ديال 19 دجنبر",       // line under the title
  "projects": [
    {
      "id": "eve-hub",            // stable slug
      "name": "The Eve Hub",      // shown on the card
      "platform": "Pinterest",    // small badge
      "emoji": "📌",              // card icon
      "accent": "#e60023",        // colour of the card's edge
      "metrics": [                // 1-3 per card, 3 reads best
        { "label": "مشاهدات شهرية", "value": "29.6k" },
        { "label": "متابعين", "value": "94" },
        { "label": "pins اليوم", "value": "11" }
      ],
      "note": "354 pins فالحساب",  // optional one line
      "url": "https://www.pinterest.com/theevehub10/"  // whole card becomes a link
    }
  ],
  "waiting": [
    {
      "title": "ثبّت التطبيق فالتليفون وفالحاسوب",
      "detail": "Android من Chrome، وWindows من Edge.",
      "tag": "دقيقة"               // optional short chip
    }
  ],
  "links": [
    { "label": "Pinterest", "url": "https://www.pinterest.com/", "emoji": "📌",
      "placeholder": true }        // optional: shows a «مؤقت» chip
  ]
}
```

Rules: `projects` and `links` are required, `waiting` may be `[]`. Any value shown is a string,
so format numbers the way they should read (`29.6k`, `87.9k`, `#291`). Keep `metrics` to three
per project so cards stay even.

### Updating it daily

`stats.json` is built, not hand-edited:

1. Collect that day's public numbers into an inputs file: `{ "updatedAt": ..., "updatedLabel": ...,
   "greeting": ..., "projects": { "<id>": { "metrics": [{ "label": ..., "value": ... }], "note": ... } } }`.
2. `node scripts/build-stats.mjs inputs.json stats.json` — card names, links and colours are pinned
   in the script, and every metric label gets its source appended (`· Pinterest`, `· YouTube`,
   `· Blogger`, `· Amazon`).
3. `node scripts/check-stats.mjs stats.json` — refuses any figure that is not visible signed out on
   the platform (Search Console, Analytics, Studio weekly or daily views, visits, revenue) and any
   card whose name or link drifted.
4. Commit `stats.json` to `main`. GitHub Pages redeploys in about a minute. Reload the app or press
   the refresh button.

When `index.html`, `manifest.webmanifest` or the icons change, bump `CACHE` in `sw.js`
(`imad-dash-v1` → `imad-dash-v2`) or installed copies keep serving the old shell.

## Installing

- **Android (Chrome):** open the link → menu ⋮ → *Add to Home screen* / *Install app*.
- **Windows (Edge):** open the link → menu ⋯ → *Apps* → *Install this site as an app*.

The in-app button appears automatically on browsers that support the install prompt; the
footer always shows the two manual routes.

## No placeholder links

The earlier `https://example.com/wp-admin` placeholder was removed from `stats.json`. Add the real
admin link only once the site is live on a host.
