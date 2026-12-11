# vylerealty

## About the project

Vylerealty is a Nairobi-first residential property discovery concept. This frontend prototype shows how buyers and renters can browse sample homes, refine a search, review property details and prepare an enquiry preview. It also includes a guided local listing-draft flow for landlords, agents and developers.

The responsive frontend lives at the repository root and can be published directly as a static site with GitHub Pages. Listings and prices are illustrative; the prototype has no connected backend, user accounts or live inventory. There is no build step, package dependency or API key.

## Repository structure

```text
.
├── index.html                  # Home, About, Contact, FAQs, data notice, discovery, details, journal and seller screens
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

## Publish with GitHub Pages

The application is already at the repository root. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, then save. Asset and data references are relative (`./assets/...`, `./data/...`) so the site works from a project-repository URL as well as a custom domain.

## Listing data

`data/properties.json` is the single source for the five illustrative sample listings; its shape is documented by `data/property.schema.json`. Bedroom and bathroom counts and filter/sort price values are numeric. Each record contains:

- `id`, `purpose` (`sale` or `rent`), `type`, `availability`, `status`
- `location`, `county`, `listedAt`, `tagline`, `title`
- `price` (display string), `priceValue` (numeric filtering/sorting value), `suffix`
- `beds`, `baths`, `size` and numeric `areaSqm`
- `image` (primary path relative to the site root), optional `images` gallery entries, `alt`, `seller`, `description`, `highlights`

Replace sample values with approved listing data before launch. Images and inventory are illustrative; enquiries are not submitted to a server. Seller drafts are stored in this browser only and can be cleared from the listing flow.

## Regenerate the Figma-importable screens

```bash
python3 tools/build_figma_screens.py
```

The script writes five files into `design/figma-import/`. They are static, self-contained SVG reference frames, not a native editable Figma project; import them into Figma and rebuild elements as native components as needed.

## Supabase foundation

The first database migration is staged in `supabase/migrations/`. It defines seller profiles, moderated listings with capped highlight tags, property-image metadata and private enquiries—including question/viewing intent and optional preferred date/time—with Row Level Security. It is **not applied to a Vylerealty project**; choose the target project and review `supabase/README.md` before applying it. Never commit database passwords, service-role keys or other secrets.

## Prototype scope

- **Home:** full-bleed, subtle looping hero video, neighbourhood discovery and a focused search.
- **About and footer:** a dedicated, shareable About page and responsive footer with property discovery, saved homes, seller, journal and Help navigation. Seller entry points use one consistent “Start a listing” action; there is no separate, duplicate “List with us” page.
- **Contact and FAQs:** self-service routes for property questions, seller drafts and common questions. No support email or phone is invented; direct contact is not connected yet.
- **Prototype & data:** an informational notice explains local saved-home and seller-draft storage, enquiry behavior and prototype limitations. It is not a legally reviewed privacy policy.
- **Results:** buy/rent search with price, type, neighbourhood, bedrooms, bathrooms, floor area, readiness and sorting filters; includes a live sq ft/m² converter beside the floor-area filter.
- **Shareable routes:** search criteria, property details, articles and utility pages can be reopened by URL. About, Contact, FAQs and Prototype & data use `?view=about`, `?view=contact`, `?view=faq` and `?view=data`.
- **Insights:** a searchable journal of area guides, buying advice and rental guidance, with article pages, related reads and shareable article URLs.
- **Saved homes:** favourites persist in this browser and stay in sync across open tabs; the header links to them beside the listing CTA with a heart icon, count badge and reduced-motion-aware heartbeat when a home is saved. No account or cross-device sync is connected.
- **Property detail:** a gallery-ready layout, listing-specific highlights, context-aware similar homes with match cues, share actions and question/viewing previews that summarize the selected property, contact preference and requested date/time.
- **Seller intake:** a three-step profile, property-details and review flow with field validation, photo selection and a listing preview. Draft text and photos autosave locally in this browser (IndexedDB when available, text-only localStorage fallback); nothing is uploaded, submitted or published.
- **Dialogs:** private-enquiry previews. Account sign-in is not shown because authentication is not connected.

The enquiry/viewing form does not send or save contact details. Seller drafts are saved only in this browser; they include the profile contact fields and selected photos when IndexedDB is available. If only the localStorage fallback is available, text is saved but photos must be selected again after a reload. Nothing is uploaded, submitted or published, and the seller screen offers a control to clear the local draft. The WhatsApp action shares the sample listing link with a contact chosen by the visitor; it does not contact a seller. Account sign-in and publishing are not connected. Add the backend, rate-limiting, verified listing content and approved privacy/legal copy before production use.
