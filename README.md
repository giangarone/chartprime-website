# ChartPrime website

## Edit and build the landing pages

Edit the shared [navbar](src/partials/navbar.html) and [footer](src/partials/footer.html) in `src/partials/`. The [layout](src/layout.html) inserts them around each page's content.

Edit the homepage in [`src/pages/index/`](src/pages/index/) and the Black Friday page in [`src/pages/blackfriday/`](src/pages/blackfriday/). Each page has a `head.html` for metadata, a `content.html` for the main markup, and an `after-footer.html` for overlays and scripts that run after the footer.

Run these commands from the repository root with Node.js:

```sh
node scripts/build.mjs
node scripts/build.mjs --check
```

The build writes `index.html` and `blackfriday.html` at the repository root. Commit the generated HTML alongside its template changes so the site can still be served as static files. The check command detects missing or stale output.

To add another root-level page, create a folder under `src/pages/` with the three page files. The folder name becomes the HTML filename. The navbar CTA links to the homepage's pricing section by default. If the new page has its own `#register` section, add its name to `pagesWithPricing` in the build script.
