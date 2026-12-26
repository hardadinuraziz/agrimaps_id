const resultNode = document.querySelector('#result');
const buttons = document.querySelectorAll('[data-plan]');
const checkoutForm = document.querySelector('#checkout-form');

const apiBaseUrl = 'http://127.0.0.1:3000';

async function createCheckout(plan, userId, customerEmail) {
  resultNode.innerHTML = `<strong>Creating checkout for ${plan}...</strong>`;

  try {
    const response = await fetch(`${apiBaseUrl}/payments/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        plan,
        customerEmail,
        ...(plan === 'ENTERPRISE'
          ? {
              organizationId: document.querySelector('#organizationId').value.trim(),
              areaHectares: Number(document.querySelector('#areaHectares').value),
            }
          : {}),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Unable to create checkout session');
    }

    const payload = await response.json();

    resultNode.replaceChildren();
    const details = document.createElement('p');
    details.textContent = `Checkout ${payload.status}: ${payload.plan} — ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: payload.currency, maximumFractionDigits: 0 }).format(payload.amount)} / bulan.`;
    const link = document.createElement('a');
    link.href = payload.url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = 'Open checkout';
    resultNode.append(details, link);
  } catch (error) {
    resultNode.textContent = `Checkout failed: ${error.message}`;
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const plan = button.dataset.plan;
    const userId = document.querySelector('#userId').value || 'demo-user-001';
    const customerEmail = document.querySelector('#customerEmail').value || 'demo@example.com';
    createCheckout(plan, userId, customerEmail);
  });
});

checkoutForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const userId = document.querySelector('#userId').value || 'demo-user-001';
  const customerEmail = document.querySelector('#customerEmail').value || 'demo@example.com';
  const plan = document.querySelector('#planSelect')?.value ?? 'PRO';
  createCheckout(plan, userId, customerEmail);
});
