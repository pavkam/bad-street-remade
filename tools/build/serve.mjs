import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const home = process.argv.includes('--lab') ? 'dist/punch-lab.html' : 'index.html';
const port = Number(process.env.BADSTR_PORT || 8088);
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};

const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const relative = path === '/' ? home : path.slice(1);

  if (relative !== 'index.html' && !/^dist\/[\w./-]+$/.test(relative)) {
    response.writeHead(404).end();

    return;
  }

  const file = resolve(root, relative);

  const published =
    relative === 'index.html'
      ? file === resolve(root, 'index.html')
      : file.startsWith(`${resolve(root, 'dist')}/`);

  if (!published) {
    response.writeHead(404).end();

    return;
  }

  try {
    const data = await readFile(file);

    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  const activePort = typeof address === 'object' && address ? address.port : port;

  console.log(`Bad Street Brawler: http://127.0.0.1:${activePort}`);
});
