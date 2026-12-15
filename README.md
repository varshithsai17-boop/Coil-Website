# COIL website — CHRIST (Deemed to be University)

The information and registration page for COIL (Collaborative Online International Learning), School of Business and Management, Bannerghatta Road Campus.

This repository is the complete website, ready to host on a CHRIST (Deemed to be University) web address.

## For the IT team: hosting

The site is **static**: one HTML page, a stylesheet, three small scripts and images.

- There is no server code, database, build step or install step.
- Registration runs on Google Forms, which the page links to.

### Steps

1. Copy everything in this repository to the web folder. You can leave out `README.md` and `.nojekyll`.
2. `index.html` is the page.

### Where it can live

All links inside the site are relative, so it works at any of these:

- a subdomain, for example `https://coil.christuniversity.in/`
- a folder on the main site, for example `https://christuniversity.in/coil/`
- any other path you choose

### Server settings

Default settings are enough. The files need these standard content types:

| Files | Content type |
|---|---|
| `.html` | `text/html` |
| `.css` | `text/css` |
| `.js` | `text/javascript` |
| `.svg` | `image/svg+xml` |
| `.jpg` | `image/jpeg` |
| `.png` | `image/png` |

### Outside services the page uses

The page itself only reads from:

- `fonts.googleapis.com` and `fonts.gstatic.com`, for the Cormorant Garamond and Heebo fonts. These are the same fonts as christuniversity.in.

It also links out to:

- `docs.google.com/forms`, for the five registration forms
- source and photo-credit links in the footer

### After it is live

In `index.html`, near the top, change the link-preview image line to the full address.

For example, if the site is at `https://christuniversity.in/coil/`:

```html
<meta property="og:image" content="https://christuniversity.in/coil/assets/img/og-image.jpg">
```

This is the picture WhatsApp, LinkedIn and email show when the link is shared.

### Linking from the main site

Point any menu item or banner at the address where the site is hosted. The page needs no other change.

## Updating the content

| To change | Edit |
|---|---|
| Registration form links, closing dates, enquiries email | `js/config.js`. The closing dates shown on the page come from here. After a theme's date passes (India time), the page marks that theme "Closed" in the "Choose your theme" window. |
| All other text (themes, organizing team, registration details) | `index.html`. Each section starts with a comment line such as `<!-- Organizing team -->`. |
| Colours, spacing, fonts | `css/styles.css` |
| The rotating globe in the top banner | `js/globe.js` (NASA Earth imagery in `assets/img/earth/`) |

## Files

```
index.html          the page
css/styles.css      all styling
js/config.js        registration links, closing dates, enquiries email
js/main.js          menu, theme details, registration window
js/globe.js         the rotating, draggable globe
assets/img/         logo, favicon, photos, Earth imagery, link-preview image
assets/img/forms/   header banners used on the five Google Forms
```

## Credits

Photographs are from Wikimedia Commons under the licences listed in the page footer. The Earth imagery is from NASA Earth Observatory and is in the public domain.

## Contact

coil.programme.brc@christuniversity.in
