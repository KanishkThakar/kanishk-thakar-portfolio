# Adding a company theme

1. Copy any file in `themes/` to `themes/<slug>.json` (slug: lowercase, dashes).
2. Fill in `company`, `role`, `track` (`engineer`, `video` or `growth`), a one-sentence `why`, and exactly three project ids from `content.json`.
3. Take `colors` and `fonts` from the company's public site: palette and tone only. Fonts must be Google Fonts families; never copy a logo, artwork or page layout.
4. Run `node build.mjs`. It validates every theme and writes `for/<slug>/index.html`.

Only use facts already in `content.json`. Every company page carries a noindex tag and a footer saying it is a personal page, not affiliated with the company.
