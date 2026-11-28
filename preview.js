'use strict';

const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const files = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/style.css', 'text/css; charset=utf-8'],
  ['/app.js', 'text/javascript; charset=utf-8'],
  ['/vault.json', 'application/json']
]);

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const file = path === '/' ? '/index.html' : path;
  if (!files.has(file)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(join(__dirname, 'site', file.slice(1)));
    response.writeHead(200, { 'Content-Type': files.get(file), 'Cache-Control': 'no-store' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(Number(process.argv[2] || 8000), '127.0.0.1', () => {
  console.log('Aper?u sur http://127.0.0.1:' + (process.argv[2] || 8000) + '/');
});
