import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { HttpError, Store } from './store.js';
import { renderInvoice } from './invoice-template.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const modulePath = fileURLToPath(import.meta.url);
const publicDir = path.resolve(moduleDir, '../public');

const staticFiles = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }]
]);

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  response.end(body);
}

async function readJson(request) {
  let body = '';

  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) {
      throw new HttpError(413, 'Requête trop volumineuse');
    }
  }

  if (!body) {
    return {};
  }

  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new HttpError(400, 'JSON invalide');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Le corps de la requête doit être un objet JSON');
  }

  return parsed;
}

async function sendStatic(response, route) {
  const asset = staticFiles.get(route);
  const content = await readFile(path.join(publicDir, asset.file));
  response.writeHead(200, {
    'Content-Type': asset.type,
    'Content-Length': content.length
  });
  response.end(content);
}

export function createHttpServer(store) {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      const route = url.pathname;

      if (route.startsWith('/api/')) {
        if (request.method === 'GET' && route === '/api/health') {
          sendJson(response, 200, { status: 'ok' });
          return;
        }

        if (request.method === 'GET' && route === '/api/clients') {
          sendJson(response, 200, { clients: store.listClients() });
          return;
        }

        if (request.method === 'POST' && route === '/api/clients') {
          const client = store.createClient(await readJson(request));
          sendJson(response, 201, { client });
          return;
        }

        if (request.method === 'GET' && route === '/api/invoices') {
          sendJson(response, 200, { invoices: store.listInvoices() });
          return;
        }

        if (request.method === 'POST' && route === '/api/payments/simulate') {
          const result = store.simulatePayment(await readJson(request));
          sendJson(response, 201, result);
          return;
        }

        const downloadMatch = route.match(/^\/api\/invoices\/([A-Za-z0-9-]+)\/download$/);
        if (request.method === 'GET' && downloadMatch) {
          const invoice = store.getInvoice(downloadMatch[1]);
          if (!invoice) {
            throw new HttpError(404, 'Facture introuvable');
          }

          const html = renderInvoice(invoice);
          response.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Disposition': `attachment; filename="facture-${invoice.number}.html"`,
            'Content-Length': Buffer.byteLength(html)
          });
          response.end(html);
          return;
        }

        throw new HttpError(404, 'Route API introuvable');
      }

      if (request.method === 'GET' && staticFiles.has(route)) {
        await sendStatic(response, route);
        return;
      }

      throw new HttpError(404, 'Page introuvable');
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) {
        console.error(error);
      }

      if (response.headersSent) {
        response.end();
        return;
      }

      sendJson(response, status, {
        error: status === 500 ? 'Erreur interne du serveur' : error.message
      });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === modulePath;

if (isMain) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  const dataFile = process.env.DATA_FILE
    ? path.resolve(process.env.DATA_FILE)
    : path.resolve(moduleDir, '../data/facturebj.json');

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('PORT doit être un numéro de port valide');
  }

  const server = createHttpServer(new Store(dataFile));
  server.listen(port, host, () => {
    console.log(`FactureBJ écoute sur ${host}:${port}`);
  });
}
