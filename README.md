# Kai's: Astro theme

> **Free theme by [Flowmance](https://www.flowmance.com/?ref=github-kais).** Use it for personal and commercial sites (see [LICENSE](LICENSE)). Live demo: https://kais-astro.flowmance.com. More free and premium Astro themes, plus 1,000+ sections: [flowmance.com/astro-templates](https://www.flowmance.com/astro-templates?ref=github-kais).

A bold one-person portfolio theme in ultramarine and stone: giant condensed type, curved section edges and a full-screen slide-in menu. Built with Astro 7, static output, no UI framework at runtime.

- **Live demo:** https://kais-astro.flowmance.com
- **Made by:** Flowmance

## What's inside

- **Astro 7** (static output) with **TypeScript** and content collections (projects).
- **GSAP 3** (ScrollTrigger, SplitText, CustomEase) replays every animation of the original design: the slide-in menu with its curved edge, split-letter hovers on the menu and buttons, the rotating photo stack and mouse-follow images in the hero, the letter-by-letter colour fill of the About text, curved section edges that flatten as you scroll, image parallax and the stacked "Let's talk" footer.
- **Lenis** smooth scrolling (off on touch screens and for visitors who prefer reduced motion).
- **lottie-web** for the small animated icons (our own Lottie files).
- **Inter** and **Anton**, self-hosted through `@fontsource` (Open Font License).
- Lighthouse 95+ in performance, best practices and SEO on every page type, on phones and desktops (accessibility 92–96: the only item left is the colour contrast of the small footer copyright line in the original design).

## Requirements

- Node.js **24** (LTS), or 22.23.4 and newer: https://nodejs.org
- npm (comes with Node)

## Get started

1. Unzip the download and open a terminal in the `theme` folder.
2. Install the packages:
   ```
   npm install
   ```
3. Start the dev server and open http://localhost:4321:
   ```
   npm run dev
   ```

On a Mac you can instead double-click `START.command` (the first time: right-click > Open). It installs the packages if needed and starts the dev server.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with live reload |
| `npm run build` | Builds the static site into `dist/` |
| `npm run preview` | Serves `dist/` locally to check the build |
| `npm run check` | Type-checks the project (`astro check`) |

## First things to change

1. **Your URL and name:** `src/theme.config.ts`
   - `siteUrl`: your live address, no trailing slash. Used for canonical links, Open Graph tags, `sitemap-index.xml` and `robots.txt`.
   - `siteName`: shown after each page title. `homeTitle`: the home page's browser-tab title.
   - `description`: default meta description.
   - `smoothScroll`: Lenis smooth wheel scrolling, set like the original (lerp 0.06). `false` gives plain browser scrolling.
   - `buyUrl`: optional purchase/"Get template" link used by demos. Leave it `""`.
2. **Contact details and social links:** the menu and footer in `src/components/shared/Navigation.astro` and `src/components/shared/Footer.astro` (social links, "book a call" link) and the hero line "Available for freelance" in `src/components/sections/home/`. The demo uses `example.com` addresses and root-domain social links.
3. **Logo and favicon:** the "K — F ©" wordmark is text in `src/components/shared/Navigation.astro`; the favicon and touch icon are in `public/assets/images/` (`logo-small.jpg`, the touch icon set in `src/data/site.json`).
4. **Forms:** forms show their success message without a server. To receive submissions, set the form's `action` to your form service's endpoint (Formspree, Basin, Netlify Forms or similar); the theme posts the form data there and shows the original success or error message.

## Pages

| Page | URL | File |
|---|---|---|
| Home | `/` | `src/pages/index.astro` |
| About | `/about` | `src/pages/about.astro` |
| Work | `/work` | `src/pages/work.astro` |
| Licensing | `/licensing` | `src/pages/licensing.astro` |
| Projects | `/project/<file name>` | `src/pages/project/[slug].astro` + `src/content/projects/` |



## Editing content

### Projects
One Markdown file per entry in `src/content/projects/`. The file name is the URL (`dark-frame.md` → `/project/dark-frame`).

- `title`
- `overview`: Statement under "Project Details"; also the meta description.
- `client`
- `year`: Two-digit year after the © (details and cards).
- `services`
- `heroImage`: Tall image beside the details.
- `wideImage`: Full-width image.
- `logo`: Logo over the full-width image.
- `gallery`: Two images at the bottom.
- `cardLogo`: Logo on the cards.
- `cardPhoto`: Photo on the cards.
- `order`: position in lists (lower comes first).
- `related`: file names listed at the bottom of the page (empty = the next ones in order).
- `cards`: the crop each list shows (lists use their own image sizes); a new entry falls back to its main image.
- `draft: true` hides an entry.

To add one, copy an existing file, rename it and change the values. Images are paths in `public/`.

### Page text
Every page is split into small section components with the original HTML inside: `src/components/sections/<page>/`. Parts shared by every page are in `src/components/shared/`. Lists of entries are in `src/components/cms/` (the first card is the template for every entry).

## Animations and accessibility

- The animations replay the original Webflow interaction data (`src/data/ix/<page>.json`) with two small engines (`src/scripts/ix2.ts`, `src/scripts/ix3.ts`) on GSAP. Timing, easing, distances and trigger points are the original's. Each page loads only its own data.
- Elements that animate in stay hidden until their first frame is ready (`src/data/head/`), so nothing flashes on load. If a script fails, everything shows after 4 seconds.
- Visitors who prefer reduced motion get native scrolling.
- Styles: the original stylesheet is `src/styles/template.css` (colours and sizes as CSS variables near the top); additions are in `src/styles/theme.css`.

## Deploy

The build is a static folder (`dist/`). Any static host works.

- **Vercel:** import the repository, framework preset "Astro", build command `npm run build`, output `dist`, Node 24.
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **Cloudflare Pages:** framework preset "Astro", build command `npm run build`, output `dist`.
- **Any host:** run `npm run build` and upload the contents of `dist/`.

Set `siteUrl` in `src/theme.config.ts` to your domain before the build.

## Credits

- Design: Flowmance (Kai's template).
- Photos: as listed on the Licensing page of the theme (`/licensing`).
- Fonts: Inter (Rasmus Andersson) and Anton (Vernon Adams), both SIL Open Font License 1.1.
- GSAP (Standard "no charge" licence), Lenis (MIT), lottie-web (MIT), Astro (MIT), installed from npm.

## Licence

See `LICENSE` (Flowmance License Agreement).
