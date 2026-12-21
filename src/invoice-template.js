function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

function formatAmount(cents, currency) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency
  }).format(cents / 100);
}

function formatDate(value) {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(new Date(value));
}

export function renderInvoice(invoice) {
  const number = escapeHtml(invoice.number);
  const clientName = escapeHtml(invoice.clientName);
  const clientEmail = escapeHtml(invoice.clientEmail);
  const amount = escapeHtml(formatAmount(invoice.amount, invoice.currency));
  const issuedAt = escapeHtml(formatDate(invoice.issuedAt));

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Facture ${number}</title>
    <style>
      body { margin: 0; background: #f3f4f8; color: #172033; font-family: Arial, sans-serif; }
      main { max-width: 760px; margin: 48px auto; padding: 48px; background: white; border-radius: 16px; }
      header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #4f46e5; padding-bottom: 24px; }
      h1 { margin: 0; color: #4f46e5; }
      .number { font-size: 20px; font-weight: bold; }
      .client { margin: 32px 0; }
      .client p { margin: 6px 0; color: #526079; }
      .total { display: flex; justify-content: space-between; align-items: center; margin-top: 32px; padding: 24px; background: #eef2ff; border-radius: 12px; }
      .total strong { font-size: 28px; color: #4338ca; }
      .paid { color: #15803d; font-weight: bold; }
      .demo { margin-top: 32px; color: #6b7280; font-size: 14px; }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div>
          <h1>FactureBJ</h1>
          <p>Facture de services</p>
        </div>
        <div>
          <div class="number">${number}</div>
          <div>${issuedAt}</div>
        </div>
      </header>
      <section class="client">
        <h2>Facturé à</h2>
        <p><strong>${clientName}</strong></p>
        <p>${clientEmail}</p>
      </section>
      <section class="total">
        <span>Montant total<br><span class="paid">Paiement simulé confirmé</span></span>
        <strong>${amount}</strong>
      </section>
      <p class="demo">Document de démonstration généré automatiquement après simulation d’un paiement.</p>
    </main>
  </body>
</html>
`;
}
