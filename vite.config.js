import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// BUILD VERSION STAMP — read the live git short-hash + commit time, FRESH on every
// request. `transformIndexHtml` runs per HTML request in dev (and once at build), so
// a hard-refresh always re-runs git → the on-screen stamp ALWAYS reflects the actual
// code the server is serving. This lets Van confirm "am I on the latest build?".
function buildStamp() {
  const read = () => {
    let hash = 'nogit', time = '';
    try {
      hash = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      time = execSync('git show -s --format=%cd --date=format:%Y-%m-%d_%H:%M HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch { /* not a git checkout — leave defaults */ }
    return { hash, time };
  };
  let isServe = true;
  return {
    name: 'emberfall-build-stamp',
    // The window.__BUILD__ stamp ships in every build (main.js uses it to detect stale clients), but the visible
    // green label is dev-server only — a release build (vite build) shows no dev text.
    configResolved(c) { isServe = c.command === 'serve'; },
    transformIndexHtml() {
      const { hash, time } = read();
      const label = `build ${hash}${time ? ' · ' + time.replace('_', ' ') : ''}`;
      const tags = [
        { tag: 'script', children: `window.__BUILD__=${JSON.stringify({ hash, time })};`, injectTo: 'head' },
        {
          tag: 'div',
          attrs: {
            id: 'build-stamp',
            style: 'position:fixed;right:5px;bottom:4px;z-index:99999;font:10px/1.4 monospace;'
              + 'color:#8fe39a;background:rgba(0,0,0,.55);padding:1px 6px;border-radius:3px;'
              + 'pointer-events:none;letter-spacing:.3px;user-select:none;',
          },
          children: label,
          injectTo: 'body',
        },
      ];
      return isServe ? tags : tags.slice(0, 1);
    },
  };
}

// Dev port pinned to 5273 — Emberfall2's OWN dedicated port (Tūhono owns 5173).
// strictPort: fail loudly rather than silently hop ports if 5273 is taken.
export default defineConfig({
  plugins: [buildStamp()],
  server: {
    port: 5273,
    strictPort: true,
    // test/tool output must never hot-reload the game mid-run (an index.html written by `npm run tour` reloaded
    // every open page and broke the runtime harness)
    watch: { ignored: ['**/scripts/runtime/_tour/**', '**/scripts/runtime/_frames/**', '**/_tmp/**'] },
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
  },
});
