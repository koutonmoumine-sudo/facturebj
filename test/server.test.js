import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Store } from '../src/store.js';
import { createHttpServer } from '../src/server.js';

test('parcours HTTP complet de la facturation', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'facturebj-server-'));
  const store = new Store(path.join(directory, 'facturebj.json'));
  const server = createHttpServer(store);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  t.after(() => new Promise((resolve) => server.close(resolve)));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(await healthResponse.json(), { status: 'ok' });

  const pageResponse = await fetch(baseUrl);
  assert.equal(pageResponse.status, 200);
  assert.match(await pageResponse.text(), /FactureBJ/);

  const clientResponse = await fetch(`${baseUrl}/api/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Awa Mensah', email: 'awa@example.com' })
  });
  assert.equal(clientResponse.status, 201);
  const { client } = await clientResponse.json();

  const paymentResponse = await fetch(`${baseUrl}/api/payments/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId: client.id, amount: '75.50', currency: 'EUR' })
  });
  assert.equal(paymentResponse.status, 201);
  const { payment, invoice } = await paymentResponse.json();
  assert.equal(payment.status, 'paid');
  assert.equal(invoice.amount, 7550);

  const invoicesResponse = await fetch(`${baseUrl}/api/invoices`);
  assert.equal(invoicesResponse.status, 200);
  const { invoices } = await invoicesResponse.json();
  assert.equal(invoices.length, 1);
  assert.equal(invoices[0].number, invoice.number);

  const downloadResponse = await fetch(`${baseUrl}/api/invoices/${invoice.id}/download`);
  assert.equal(downloadResponse.status, 200);
  assert.match(downloadResponse.headers.get('content-disposition'), /attachment/);
  const html = await downloadResponse.text();
  assert.match(html, new RegExp(invoice.number));
  assert.match(html, /Awa Mensah/);
});
