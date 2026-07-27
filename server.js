import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createRequestListener } from '@react-router/node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const buildServer = () => import('./build/server/index.js');
const listener = createRequestListener({
  build: buildServer,
  mode: process.env.NODE_ENV || 'production',
});

const publicDir = path.join(__dirname, 'build/client');

const mimeTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.woff2', 'font/woff2'],
  ['.woff', 'font/woff'],
]);

async function serveStaticFile(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);
  const filePath = path.join(publicDir, pathname);

  if (!filePath.startsWith(publicDir)) {
    return false;
  }

  try {
    const stat = await fs.stat(filePath);

    if (!stat.isFile()) {
      return false;
    }

    const contents = await fs.readFile(filePath);
    response.statusCode = 200;
    response.setHeader('Content-Type', mimeTypes.get(path.extname(filePath)) || 'application/octet-stream');
    response.end(contents);
    return true;
  } catch {
    return false;
  }
}

const server = http.createServer(async (request, response) => {
  if (await serveStaticFile(request, response)) {
    return;
  }

  listener(request, response);
});

const port = Number(process.env.PORT || 3000);

server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});