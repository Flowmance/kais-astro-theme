# Changelog

## 1.0.3 (2026-12-02)
- The small arrow on the work cards (home, work page and the other-projects list on project pages) is back; 1.0.2 left those images without a source, so the arrow did not show.

## 1.0.2 (2026-11-14)
- Adds the 404 page (`src/pages/404.astro`) from the original template's own /404 page: same markup, classes and interactions, with the theme's shared navigation and footer. Unknown URLs now show it instead of the host's plain "not found" page. Lighthouse on the 404: phone 99 / 95 / 100 / 100, desktop 100 / 95 / 100 / 100.

## 1.0.1 (2026-11-13)
- Adds public/favicon.ico (the theme's own icon), so pages the host serves itself, like its default 404 page, show the icon instead of a console error.

## 1.0.0 (2026-11-13)
- First release of Kai's for Astro 7: 9 pages built from the original design, same layout, animations and timing.
- Contact details are placeholders (example.com); the "CoreOS" client logo is replaced by our own "Corevo" mark; "Webflow" wording replaced by neutral text.
- Images get measured sizes, reserved boxes and lazy loading, the stylesheet is inlined: Lighthouse 95+ on every page type.
