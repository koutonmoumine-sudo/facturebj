import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { HttpError, Store } from '../src/store.js';
import { renderInvoice } from '../src/invoice-template.js';

async function createStore(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'facturebj-store-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return new Store(path.join(directory, 'facturebj.json'));
}

test('crée un client normalisé et le persiste', async (t) => {
  const store = await createStore(t);
  const client = store.createClient({ name: '  Awa Mensah  ', email: ' AWA@EXAMPLE.COM ' });

  assert.equal(client.name, 'Awa Mensah');
  assert.equal(client.email, 'awa@example.com');
  assert.deepEqual(new Store(store.filePath).listClients(), [client]);

  assert.throws(
    () => store.createClient({ name: 'A', email: 'invalide' }),
    (error) => error instanceof HttpError && error.status === 400
  );
  assert.throws(
    () => store.createClient({ name: 'Autre client', email: 'awa@example.com' }),
    (error) => error instanceof HttpError && error.status === 409
  );
});

test('génère une facture numérotée après chaque paiement simulé', async (t) => {
  const store = await createStore(t);
  const client = store.createClient({ name: 'Awa Mensah', email: 'awa@example.com' });

  const first = store.simulatePayment({ clientId: client.id, amount: '125,50', currency: 'eur' });
  assert.equal(first.payment.status, 'paid');
  assert.equal(first.payment.amount, 12550);
  assert.equal(first.invoice.amount, 12550);
  assert.equal(first.invoice.currency, 'EUR');
  assert.equal(first.invoice.clientName, 'Awa Mensah');
  assert.match(first.invoice.number, /^FAC-\d{4}-0001$/);

  const second = store.simulatePayment({ clientId: client.id, amount: 20, currency: 'XOF' });
  assert.match(second.invoice.number, /^FAC-\d{4}-0002$/);
  assert.equal(store.listInvoices().length, 2);
  assert.equal(new Store(store.filePath).listInvoices().length, 2);
});

test('refuse un paiement pour un client inconnu ou un montant invalide', async (t) => {
  const store = await createStore(t);
  const client = store.createClient({ name: 'Awa Mensah', email: 'awa@example.com' });

  assert.throws(
    () => store.simulatePayment({ clientId: 'inconnu', amount: 10 }),
    (error) => error instanceof HttpError && error.status === 404
  );
  assert.throws(
    () => store.simulatePayment({ clientId: client.id, amount: 0 }),
    (error) => error instanceof HttpError && error.status === 400
  );
});

test('échappe le contenu client dans la facture HTML', async (t) => {
  const store = await createStore(t);
  const client = store.createClient({
    name: 'Awa <script>alert(1)</script>',
    email: 'awa@example.com'
  });
  const { invoice } = store.simulatePayment({ clientId: client.id, amount: 10 });
  const html = renderInvoice(invoice);

  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.match(html, /Document de démonstration/);
});
