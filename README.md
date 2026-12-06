# Personal Homepage

Built with React. Layout based on [jianzhi-1.github.io](https://github.com/jianzhi-1/jianzhi-1.github.io).

## Editing

- Text and links: `src/content.js`
- Images: `src/static/` (then point to them in `src/content.js`)

## Publishing

GitHub Pages serves this site from the root of `main`, so after editing, rebuild and push:

```shell
npm install
npm run publish-site
git add -A && git commit -m "Update site" && git push
```

On Node 17 or newer, run `export NODE_OPTIONS=--openssl-legacy-provider` first.

To preview locally: `npm start`.
