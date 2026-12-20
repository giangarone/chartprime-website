# ChartPrime website

## Edit and build the landing pages

Edit the shared [navbar](src/partials/navbar.html) and [footer](src/partials/footer.html) in `src/partials/`. The [layout](src/layout.html) inserts them around each page's content.

Edit the homepage in [`src/pages/index/`](src/pages/index/). Each page has a `head.html` for metadata, a `content.html` for the main markup, and an `after-footer.html` for overlays and scripts that run after the footer.

Run these commands from the repository root with Node.js:

```sh
node scripts/build.mjs
node scripts/build.mjs --check
```

The build writes `index.html` and `bravo.html` at the repository root. Both pages use the homepage templates. Pricing differences for Bravo are defined in [`scripts/pricing.mjs`](scripts/pricing.mjs), which generates the relevant plan card features and comparison rows for both pages. Commit the generated HTML alongside its template changes so the site can still be served as static files. The check command detects missing or stale output.

To add another root-level page, create a folder under `src/pages/` with the three page files. The folder name becomes the HTML filename. The navbar CTA links to the homepage's pricing section by default. If the new page has its own `#register` section, add its name to `pagesWithPricing` in the build script.

## Edit the AEO pages

The ten pages use the copy and metadata in [`src/aeo/`](src/aeo/) and share [`scripts/aeo.mjs`](scripts/aeo.mjs) and [`css/aeo.css`](css/aeo.css). The build writes each page as a directory index at its configured route, so `/use-cases/day-trading` comes from `use-cases/day-trading/index.html`. Commit the generated route files with the source changes.

Serve the repository root with a static HTTP server to preview the pages and their shared assets. The homepage, Bravo, and pricing page share [`src/partials/checkout.html`](src/partials/checkout.html). The pricing page displays the standard rates in [`src/aeo/pricing.json`](src/aeo/pricing.json) and sends visitors to the live ChartPrime signup entry.
