// Copies the production build to the repository root, where GitHub Pages
// serves the site from (branch main, folder /). Run with: npm run publish-site
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const build = path.join(root, 'build');

// Remove the previous build's files from the root.
for (const name of ['static', 'index.html', '404.html', 'asset-manifest.json',
                    'manifest.json', 'robots.txt', 'favicon.svg', 'favicon.ico', 'icon-192.png']) {
  fs.rmSync(path.join(root, name), { recursive: true, force: true });
}

fs.cpSync(build, root, { recursive: true });

// GitHub Pages serves 404.html for unknown paths, so links such as /about
// load the app, which then shows the right page.
fs.copyFileSync(path.join(root, 'index.html'), path.join(root, '404.html'));

// Serve files as they are, without Jekyll.
fs.writeFileSync(path.join(root, '.nojekyll'), '');

console.log('Copied build/ to the repository root. Commit and push to publish.');
