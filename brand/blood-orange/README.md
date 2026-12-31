# Blood Orange logo: instructions for Claude Code

The WikiNova logo in Blood Orange: the same shape as the original, with the folds melted together into soft light and dark (Connor's choice, 31 December 2026, replacing the version with separate facets). The steps below are how the swap was made, for the next time. `preview.png` shows the version with facets beside the new one.

## 1. Replace these files

Each new file has the same name, size and format as the one it replaces, so only the `?v=` numbers on the icon links in `index.html` need raising (browsers keep the old files for four hours).

| Copy from `brand/blood-orange/` | Over | Used for |
|---|---|---|
| `icon-192.png` | `icon-192.png` | Top bar logo, browser icon, search engine data in `index.html` |
| `favicon.ico` | `favicon.ico` | Browser tab (16, 32 and 48 pixels) |
| `favicon-48.png` | `favicon-48.png` | Search results icon |
| `apple-touch-icon.png` | `apple-touch-icon.png` | iPhone and iPad home screen |
| `og-image.png` | `og-image.png` | Picture shown when a link is shared |
| `wikinova-logo.png` | `wikinova-logo.png` | Full logo with text, for light backgrounds |
| `extension/icon16.png`, `icon48.png`, `icon128.png` | the same names in `extension/` | Browser extension |

From the root of the repo:

```sh
cp brand/blood-orange/*.png brand/blood-orange/favicon.ico .
rm preview.png
cp brand/blood-orange/extension/*.png extension/
```

## 2. Rebuild the extension zip

`WikiNova-extension.zip` holds a copy of everything in `extension/`, with the files at the top level of the zip (no folder inside). Rebuild it so that it has the new icons.

## 3. Check

- `git status` lists nine changed images and the zip, and nothing else.
- The top bar logo looks right on the page in light and dark, and on a phone-sized screen.
- Browsers keep old icons for a while, so check the tab icon in a private window.

## Keep in mind

- Do not redraw, recolour, stretch or flatten the logo. For any other size, export it from `svg/`. The SVGs blend the colours with a blur filter: browsers draw it correctly, but some drawing apps do not, so use a PNG there.
- `svg/wikinova-icon.svg` is the icon alone, `wikinova-icon-square.svg` is the same on a square, and the two `wikinova-logo-on-…` files have the text.
- Text colours: WIKI is `#2A2A2A` on light and `#FFFFFF` on dark (`#F5F3EB` in `og-image.png`). NOVA is the Blood Orange gradient, identical on every background: left to right from the edge of the N to the edge of the A, `#FFA82E` 0%, `#EE5A29` 42%, `#E22426` 66%, `#E01B24` 80%, `#E63E28` 90%, `#F47A30` 100%.
- The rest of the site's colours stay as they are unless Connor asks.
- Two other sites have copies. Forever Hub (repo 8CD13/ForeverHub): `public/icons/wikinova.png` is `icon-192.png` and `public/icons/wikinova.svg` is `svg/wikinova-icon.svg`; then run `node arrive/make.mjs` there, which updates `arrive.js` here. Vetted: `public/wikinova-icon.svg`, for its corner button, is also `svg/wikinova-icon.svg`.
