import { defineConfig } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const partials = resolve(root, 'src/partials');
const pages = {
  home: 'index.html',
  work: 'work/index.html',
  products: 'products/index.html',
  horizonui: 'products/horizonui/index.html',
  meter: 'products/agent-cache-meter/index.html',
  collective: 'products/agent-collective/index.html',
  contact: 'contact/index.html',
  privacy: 'privacy/index.html',
  notFound: '404.html',
};

/** `<!-- @nav:work -->` inserts src/partials/nav.html and marks the Work link current; `<!-- @footer -->` the footer. */
function htmlPartials() {
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/<!--\s*@(\w+)(?::(\w+))?\s*-->/g, (_, name, current) => {
          const part = readFileSync(resolve(partials, `${name}.html`), 'utf8');
          return current ? part.replace(`data-page="${current}"`, `data-page="${current}" aria-current="page"`) : part;
        }),
    },
    configureServer(server) {
      server.watcher.add(partials);
      server.watcher.on('change', (file) => file.startsWith(partials) && server.ws.send({ type: 'full-reload' }));
    },
  };
}

/** Dev only: `/products/crisp/` serves public/products/crisp/index.html, as GitHub Pages does; Vite serves public files only by exact path. */
function publicIndex() {
  return {
    name: 'public-index',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = req.url.split('?')[0];
        if (path.endsWith('/') && existsSync(resolve(root, 'public', `.${path}index.html`))) req.url = `${path}index.html`;
        next();
      });
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [htmlPartials(), publicIndex()],
  build: {
    rolldownOptions: { input: Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, resolve(root, v)])) },
  },
});
