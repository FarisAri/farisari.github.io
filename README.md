# Personal Homepage

Built with React. Layout based on [jianzhi-1.github.io](https://github.com/jianzhi-1/jianzhi-1.github.io).

## Editing

- Text and links: `src/content.js`
- Pages in the menu, their titles and descriptions: `src/pages.json` (set `"hidden": true` to hide a page)
- Images: `src/static/` (then point to them in `src/content.js`)
- Secret words for the Imposter game: `src/imposterWords.js`
- Geometry app: `public/curvature-cabinet/index.html` is a copy of `index.html` from [Curvature-Cabinet](https://github.com/FarisAri/Curvature-Cabinet). Make changes there, then copy the file over.
- Resume: replace `public/resume.pdf`. The picture of it shown on phones is remade when the site is published.

## Publishing

Push to `main`. The "Deploy site" GitHub Action builds the site and publishes it
to GitHub Pages in about a minute. Edits made in GitHub's web editor work too.

## Local preview

```shell
npm install
npm start
```

On Node 17 or newer, run `export NODE_OPTIONS=--openssl-legacy-provider` first.
