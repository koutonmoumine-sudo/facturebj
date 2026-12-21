import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

function emptyData() {
  return {
    version: 1,
    clients: [],
    payments: [],
    invoices: [],
    invoiceSequence: 0
  };
}

function parseAmount(value) {
  if (!['number', 'string'].includes(typeof value)) {
    throw new HttpError(400, 'Le montant est invalide');
  }

  const normalized = typeof value === 'string' ? value.trim().replace(',', '.') : value;
  const amount = Number(normalized);
  const cents = Math.round(amount * 100);

  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(cents) || cents <= 0) {
    throw new HttpError(400, 'Le montant doit être supérieur à zéro');
  }

  return cents;
}

export class Store {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = this.load();
  }

  load() {
    if (!fs.existsSync(this.filePath)) {
      return emptyData();
    }

    const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
    const invoices = Array.isArray(parsed.invoices) ? parsed.invoices : [];

    return {
      version: 1,
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      invoices,
      invoiceSequence: Number.isInteger(parsed.invoiceSequence) ? parsed.invoiceSequence : invoices.length
    };
  }

  persist() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(temporaryPath, `${JSON.stringify(this.data, null, 2)}\n`);
    fs.renameSync(temporaryPath, this.filePath);
  }

  listClients() {
    return this.data.clients
      .map((client) => ({ ...client }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  createClient(input) {
    const name = String(input.name ?? '').trim();
    const email = String(input.email ?? '').trim().toLowerCase();

    if (name.length < 2 || name.length > 120) {
      throw new HttpError(400, 'Le nom du client doit contenir entre 2 et 120 caractères');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpError(400, 'L’adresse e-mail du client est invalide');
    }

    if (this.data.clients.some((client) => client.email === email)) {
      throw new HttpError(409, 'Un client utilise déjà cet e-mail');
    }

    const client = {
      id: randomUUID(),
      name,
      email,
      createdAt: new Date().toISOString()
    };

    this.data.clients.push(client);
    this.persist();
    return { ...client };
  }

  withClient(invoice) {
    const client = this.data.clients.find((item) => item.id === invoice.clientId);

    return {
      ...invoice,
      clientName: client ? client.name : 'Client inconnu',
      clientEmail: client ? client.email : ''
    };
  }

  listInvoices() {
    return this.data.invoices
      .map((invoice) => this.withClient(invoice))
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  }

  getInvoice(id) {
    const invoice = this.data.invoices.find((item) => item.id === id);
    return invoice ? this.withClient(invoice) : null;
  }

  simulatePayment(input) {
    const client = this.data.clients.find((item) => item.id === input.clientId);

    if (!client) {
      throw new HttpError(404, 'Client introuvable');
    }

    const amount = parseAmount(input.amount);
    const currency = String(input.currency ?? 'EUR').trim().toUpperCase();

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new HttpError(400, 'La devise doit contenir trois lettres');
    }

    const now = new Date();
    const payment = {
      id: randomUUID(),
      clientId: client.id,
      amount,
      currency,
      status: 'paid',
      paidAt: now.toISOString()
    };

    this.data.invoiceSequence += 1;
    const sequence = String(this.data.invoiceSequence).padStart(4, '0');
    const invoice = {
      id: randomUUID(),
      number: `FAC-${now.getUTCFullYear()}-${sequence}`,
      clientId: client.id,
      paymentId: payment.id,
      amount,
      currency,
      issuedAt: now.toISOString()
    };

    this.data.payments.push(payment);
    this.data.invoices.push(invoice);
    this.persist();

    return {
      payment: { ...payment },
      invoice: this.withClient(invoice)
    };
  }
}
