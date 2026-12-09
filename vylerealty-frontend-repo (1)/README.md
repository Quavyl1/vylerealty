# vylerealty

## About the project

Vylerealty is a Nairobi-first residential property discovery concept. This frontend prototype shows how buyers and renters can browse sample homes, refine a search, review property details and contact a listing. It also includes a guided listing-start flow for landlords, agents and developers.

This repository contains the responsive frontend for the Nairobi pilot. Listings and prices are illustrative; the prototype has no backend, user accounts or live inventory. It is organized for direct upload to GitHub and can be published as a static site with GitHub Pages. There is no build step, package dependency or API key.

## Repository structure

```text
.
├── index.html                  # Home, results, property detail and seller screens
├── styles.css                  # Responsive design system and page styling
├── app.js                      # Frontend interactions and JSON data loader
├── data/
│   ├── properties.json         # Illustrative listing records used by the prototype
│   └── property.schema.json   # JSON Schema for the listing array
├── assets/
│   ├── hero.jpg
│   ├── hero-pan.webm
│   ├── hero-pan.mp4
│   ├── house.jpg
│   ├── apartment.jpg
│   └── vylerealty-logo.svg
├── design/
│   └── figma-import/           # Static SVG reference screens for Figma
├── tools/
│   └── build_figma_screens.py  # Regenerates the SVG reference screens
├── supabase/
│   ├── README.md
│   └── migrations/              # SQL schema and RLS changes
├── .gitattributes
├── .gitignore
└── README.md
```

## Run locally

The app fetches its sample listings from `data/properties.json`, so serve the repository over HTTP rather than opening `index.html` as a `file://` URL.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Upload and publish with GitHub Pages

1. Use the target repository [Quavyl1/vylerealty](https://github.com/Quavyl1/vylerealty) and upload the **contents of this folder** to its root.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/(root)`, then save.
4. Keep asset and data references relative (`./assets/...`, `./data/...`) so the site works from a project-repository URL as well as a custom domain.

## Listing data

`data/properties.json` is the single source for the five illustrative sample listings; its shape is documented by `data/property.schema.json`. Bedroom and bathroom counts and filter/sort price values are numeric. Each record contains:

- `id`, `purpose` (`sale` or `rent`), `type`, `availability`, `status`
- `location`, `county`, `listedAt`, `tagline`, `title`
- `price` (display string), `priceValue` (numeric filtering/sorting value), `suffix`
- `beds`, `baths`, `size` and numeric `areaSqm`
- `image` (primary path relative to the site root), optional `images` gallery entries, `alt`, `seller`, `description`, `highlights`

Replace sample values with approved listing data before launch. Images and inventory are illustrative; the prototype does not submit enquiries or persist seller information.

## Regenerate the Figma-importable screens

```bash
python3 tools/build_figma_screens.py
```

The script writes five files into `design/figma-import/`. They are static, self-contained SVG reference frames, not a native editable Figma project; import them into Figma and rebuild elements as native components as needed.

## Supabase foundation

The first database migration is staged in `supabase/migrations/`. It defines seller profiles, moderated listings with capped highlight tags, property-image metadata and private enquiries—including question/viewing intent and optional preferred date/time—with Row Level Security. It is **not applied yet**; create a Supabase project, then apply the migration after reviewing `supabase/README.md`. Never commit database passwords, service-role keys or other secrets.

## Prototype scope

- **Home:** full-bleed, subtle looping hero video, neighbourhood discovery and a focused search.
- **Results:** buy/rent search with price, type, neighbourhood, bedrooms, bathrooms, floor area, readiness and sorting filters; active filters can be removed individually.
- **Shareable discovery:** search criteria and property details are encoded in the URL so a link can reopen the same sample view.
- **Saved homes:** favourites persist in this browser only; no account or cross-device sync is connected.
- **Property detail:** a gallery-ready layout, facts, context-aware similar homes, share actions and question/viewing-request previews.
- **Seller intake:** landlord, agent and developer entry flow with a review step preview.
- **Dialogs:** sign-in and private-enquiry demonstrations.

The enquiry/viewing form does not send or save contact details. The WhatsApp action shares the sample listing link with a contact chosen by the visitor; it does not contact a seller. Sign-in and seller actions are also demonstrations only. Add the backend, rate-limiting, verified listing content and approved privacy/legal copy before production use.
