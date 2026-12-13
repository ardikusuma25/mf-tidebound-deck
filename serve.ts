// serve.ts: a tiny static file server for local play and screenshot work.
// Serves the game/ directory on http://localhost:8080 with no dependencies:
//   node serve.ts
// Then open http://localhost:8080/?seed=7 — or a staged scene such as
// http://localhost:8080/?shot=cover&seed=9

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), 'game');
const port = Number(process.env.PORT || 8080);

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', 'http://localhost');
    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    // Normalise and refuse anything that climbs out of the game directory.
    const filePath = normalize(join(gameRoot, requested));
    if (!filePath.startsWith(gameRoot)) {
      response.writeHead(403, { 'content-type': 'text/plain' });
      response.end('Forbidden');
      return;
    }
    const body = await readFile(filePath);
    response.writeHead(200, {
      'content-type': CONTENT_TYPES[extname(filePath)] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end('Not found');
  }
});

server.listen(port, () => {
  console.log(`TIDEBOUND serving game/ at http://localhost:${port}/`);
});
