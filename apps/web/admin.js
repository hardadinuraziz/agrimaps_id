const apiBaseUrl = 'http://127.0.0.1:3000';

async function loadData() {
  const [summaryRes, invoicesRes, transactionsRes, auditRes] = await Promise.all([
    fetch(`${apiBaseUrl}/payments/summary`),
    fetch(`${apiBaseUrl}/payments/invoices`),
    fetch(`${apiBaseUrl}/payments/transactions`),
    fetch(`${apiBaseUrl}/payments/audit-log`),
  ]);

  const summary = summaryRes.ok ? await summaryRes.json() : { invoiceCount: 0, transactionCount: 0, auditCount: 0, totalRevenue: 0 };
  const invoices = invoicesRes.ok ? await invoicesRes.json() : [];
  const transactions = transactionsRes.ok ? await transactionsRes.json() : [];
  const audit = auditRes.ok ? await auditRes.json() : [];

  document.querySelector('#invoice-count').textContent = String(summary.invoiceCount ?? invoices.length);
  document.querySelector('#transaction-count').textContent = String(summary.transactionCount ?? transactions.length);
  document.querySelector('#audit-count').textContent = String(summary.auditCount ?? audit.length);

  document.querySelector('#invoice-body').innerHTML = invoices.length
    ? invoices
        .map(
          (invoice) => `
            <tr>
              <td>${invoice.id}</td>
              <td>${invoice.userId}</td>
              <td>${invoice.plan}</td>
              <td>${invoice.amount} ${invoice.currency}</td>
              <td>${invoice.status}</td>
            </tr>
          `,
        )
        .join('')
    : '<tr><td colspan="5">No invoices</td></tr>';

  document.querySelector('#transaction-body').innerHTML = transactions.length
    ? transactions
        .map(
          (transaction) => `
            <tr>
              <td>${transaction.id}</td>
              <td>${transaction.userId}</td>
              <td>${transaction.plan}</td>
              <td>${transaction.type}</td>
              <td>${transaction.status}</td>
            </tr>
          `,
        )
        .join('')
    : '<tr><td colspan="5">No transactions</td></tr>';

  document.querySelector('#audit-body').innerHTML = audit.length
    ? audit
        .map(
          (entry) => `
            <tr>
              <td>${entry.eventType}</td>
              <td>${entry.userId}</td>
              <td>${entry.status}</td>
              <td>${entry.provider}</td>
            </tr>
          `,
        )
        .join('')
    : '<tr><td colspan="4">No audit events</td></tr>';

  if (summary.totalRevenue !== undefined) {
    const revenueBlock = document.createElement('div');
    revenueBlock.style.marginTop = '12px';
    revenueBlock.textContent = `Revenue captured: $${Number(summary.totalRevenue).toFixed(2)}`;
    document.querySelector('.container').appendChild(revenueBlock);
  }
}

loadData().catch((error) => {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div style="color: #b83838; margin-top: 16px;">Unable to load payment data: ${error.message}</div>`,
  );
});
