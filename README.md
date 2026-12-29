# Personal Homepage

Built with React and Vite. `npm run build` writes every page as complete HTML (`scripts/prerender.js`). Layout based on [jianzhi-1.github.io](https://github.com/jianzhi-1/jianzhi-1.github.io).

## Editing

- Text and links: `src/content.js`
- Pages in the menu, their titles and descriptions: `src/pages.json` (set `"hidden": true` to hide a page)
- Pictures shown when a page is shared: `public/social/`, set by `"image"` in `src/pages.json`. Pages without one use `public/social-card.png`
- The build looks for slips such as a link to a page that doesn't exist or a term without a year, and says what to fix: `scripts/check-content.js`. Until then the site stays as it was
- Wrong addresses: `src/nearest-page.js` picks the page to suggest, with a list of other words for each page. `suggest` in `src/search.js` adds what the search finds for the words in the address
- Images: `src/static/` (then point to them in `src/content.js`)
- Geometry app: `public/curvature-cabinet/index.html` is a copy of `index.html` from [Curvature-Cabinet](https://github.com/FarisAri/Curvature-Cabinet). Make changes there, then copy the file over. The build serves its libraries and fonts from this site (`scripts/cabinet.js`), and adds a better fit on phones, a link back, and an address for each model (`scripts/cabinet-extras.html`); if the app moves to a new version of three.js or KaTeX, change it in `package.json` too
- Resume: replace `public/resume.pdf`, and make the same change under `resume` in `src/content.js`, which is the text shown on the page
- Home page "This year" line, and the text under the spinning surface: `home` in `src/content.js`. The surface itself is `src/Surface.jsx`, with its math in `src/torus.js`
- About page: the "Right now" list fills itself in from the resume, coursework and reading list in `src/content.js`
- Links from a course, book or resume entry to a demo: `demos` and `demo` in `src/content.js`
- To send someone the courses in one subject, choose it on the Coursework page and copy the address, such as `/coursework#ece`
- The picture on the Coursework page of which courses build on which: `map` under `coursework` in `src/content.js`. When you add a term, add what its new courses need first to `builds`
- Lab page: text under `lab` in `src/content.js`, demos in `src/lab`, their small pictures in `src/lab/Thumbnail.jsx`. What a visitor sets up there is kept for the tab by `src/lab/kept.js`. The formulas a visitor types for a vector field are read by `src/lab/formula.js`
- "The math" under each demo: `src/lab/notes.md`, with formulas in LaTeX between dollar signs
- Chess page: `src/Chess.jsx`. The puzzles are in `src/Puzzle.jsx` and `src/mates.js`, and the computer opponent, which also finds the turning point of a game, in `src/chess-engine`. `public/chess-games.json` is a saved copy of the games, shown while chess.com loads; the published copy is brought up to date every week, and `npm run games` does the same for the one here
- Cube page: `src/Cube.jsx`, with the moves and averages in `src/cube.js`, the scrambles in `src/scrambles.js`, the visitor's own moves in `src/OwnMoves.jsx` and `src/own-moves.js`, the 3D cube in `src/Cube3D.jsx`, the chart of times in `src/SolveChart.jsx`, saving to and loading from files in `src/cube-file.js`, and the solver in `src/CubeSolver.jsx` and `src/cube-solver.js`
- Search: `src/Search.jsx`. It fills itself in from `src/content.js`; the parts of the Chess and Cube pages are listed in `src/search.js`
- Cube times and solved puzzles are kept in each visitor's browser: `src/saved-list.js`
- The site works without a connection after the first visit: `src/sw.js`, with the list of files made by `scripts/offline.js`. Read the note at the top before removing it
- The Lab, Chess and Cube pages are files of their own, so the other pages start sooner: `src/page-parts.js`
- Colors, light and dark: the top of `src/index.css`

## Tests

`npm test` checks the math and the chess and cube logic (`tests/`). It also runs on every pull
request, and before anything is published.

`npm run check` opens every page of the built site in Chrome, at the size of a phone and of a laptop, and presses
its buttons (`scripts/check-pages.js`). It finds errors, links that lead nowhere, missing pictures, pages wider
than the screen, and buttons on a phone that are too small for a finger. It then does so again with every text swapped,
the way Chrome does it when it translates a page (`src/jsx/jsx-runtime.js` is what makes React cope with that). It runs
in the same places, after the build. If it finds something, the site stays as it was, and the Actions tab says which
page and which button. It also opens every model and part of Curvature Cabinet, so if an edit to
`public/curvature-cabinet/index.html` breaks something that `scripts/cabinet-extras.html` relies on, it says what, and the live site stays as it was.

Text that must never be translated, such as formulas, chess moves, times and names, has `translate="no"`.

## Publishing

Push to `main`. The "Deploy site" GitHub Action builds the site and publishes it
to GitHub Pages in about two minutes. It also runs every Monday, to pick up newer chess games. Edits made in GitHub's web editor work too.

## Local preview

```shell
npm install
npm start
```

This needs Node 22.12 or newer. To see the site exactly as it will be published, run
`npm run build` and then `npm run preview`.
