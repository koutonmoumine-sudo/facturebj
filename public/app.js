const statusElement = document.querySelector('#status');
const clientForm = document.querySelector('#client-form');
const paymentForm = document.querySelector('#payment-form');
const clientSelect = document.querySelector('#client-id');
const amountInput = document.querySelector('#amount');
const clientsList = document.querySelector('#clients-list');
const invoicesList = document.querySelector('#invoices-list');
const clientCount = document.querySelector('#client-count');
const invoiceCount = document.querySelector('#invoice-count');

function showStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.className = `status visible${isError ? ' error' : ''}`;
}

async function api(route, options = {}) {
  const response = await fetch(route, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : {}
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Erreur inattendue');
  }

  return data;
}

function formatAmount(cents, currency) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency
  }).format(cents / 100);
}

function formatDate(value) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value));
}

function showEmpty(container, message) {
  const paragraph = document.createElement('p');
  paragraph.className = 'empty';
  paragraph.textContent = message;
  container.append(paragraph);
}

async function loadClients() {
  const { clients } = await api('/api/clients');
  clientSelect.replaceChildren();
  clientsList.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Sélectionnez un client';
  clientSelect.append(placeholder);

  clientCount.textContent = `${clients.length} client${clients.length > 1 ? 's' : ''}`;

  if (clients.length === 0) {
    showEmpty(clientsList, 'Aucun client pour le moment.');
    return;
  }

  for (const client of clients) {
    const option = document.createElement('option');
    option.value = client.id;
    option.textContent = `${client.name} — ${client.email}`;
    clientSelect.append(option);

    const item = document.createElement('li');
    const name = document.createElement('strong');
    const email = document.createElement('span');
    name.textContent = client.name;
    email.textContent = client.email;
    item.append(name, email);
    clientsList.append(item);
  }
}

async function loadInvoices() {
  const { invoices } = await api('/api/invoices');
  invoicesList.replaceChildren();
  invoiceCount.textContent = `${invoices.length} facture${invoices.length > 1 ? 's' : ''}`;

  if (invoices.length === 0) {
    showEmpty(invoicesList, 'Les factures générées apparaîtront ici.');
    return;
  }

  for (const invoice of invoices) {
    const article = document.createElement('article');
    article.className = 'invoice';

    const details = document.createElement('div');
    const title = document.createElement('h3');
    const meta = document.createElement('p');
    title.textContent = invoice.number;
    meta.textContent = `${invoice.clientName} · ${formatDate(invoice.issuedAt)}`;
    details.append(title, meta);

    const amount = document.createElement('strong');
    amount.className = 'amount';
    amount.textContent = formatAmount(invoice.amount, invoice.currency);

    const download = document.createElement('a');
    download.className = 'download';
    download.href = `/api/invoices/${encodeURIComponent(invoice.id)}/download`;
    download.textContent = 'Télécharger la facture HTML';

    article.append(details, amount, download);
    invoicesList.append(article);
  }
}

clientForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(clientForm);

  try {
    await api('/api/clients', {
      method: 'POST',
      body: JSON.stringify({ name: data.get('name'), email: data.get('email') })
    });
    clientForm.reset();
    showStatus('Client ajouté avec succès.');
    await loadClients();
  } catch (error) {
    showStatus(error.message, true);
  }
});

paymentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(paymentForm);

  try {
    const { invoice } = await api('/api/payments/simulate', {
      method: 'POST',
      body: JSON.stringify({
        clientId: data.get('clientId'),
        amount: data.get('amount'),
        currency: data.get('currency')
      })
    });
    amountInput.value = '';
    showStatus(`Paiement simulé. Facture ${invoice.number} générée.`);
    await loadInvoices();
  } catch (error) {
    showStatus(error.message, true);
  }
});

Promise.all([loadClients(), loadInvoices()]).catch((error) => {
  showStatus(error.message, true);
});
