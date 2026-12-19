function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openPrintableInvoice({ library, student, subscription }) {
  if (!subscription) return;

  const libName = escapeHtml(library?.name || 'LibraFlow Reading Room');
  const libAddress = escapeHtml(library?.address || '2nd Floor, Knowledge Hub, New Delhi');
  const libPhone = escapeHtml(library?.phone || '+91 98765 43210');

  const studentName = escapeHtml(student?.name || 'Student');
  const studentEmail = escapeHtml(student?.email || '');
  const memberCode = escapeHtml(student?.memberCode || '');

  const receiptNo = escapeHtml(subscription.receiptNo);
  const planName = escapeHtml(subscription.planName);
  const paymentMode = escapeHtml((subscription.paymentMode || 'razorpay').toUpperCase());
  const paymentId = escapeHtml(subscription.razorpayPaymentId || 'Counter / Direct');
  const amount = Number(subscription.amount || 0).toLocaleString('en-IN');

  const issuedDate = new Date(subscription.createdAt || subscription.startsAt).toLocaleDateString(
    'en-IN',
    { day: '2-digit', month: 'short', year: 'numeric' }
  );
  const validFrom = new Date(subscription.startsAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const validUntil = new Date(subscription.endsAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Invoice ${receiptNo} - ${libName}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
      .sheet { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 36px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06); }
      .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #eef2ff; padding-bottom: 20px; }
      .brand { font-size: 22px; font-weight: 800; color: #1e1b4b; }
      .muted { color: #64748b; font-size: 13px; margin-top: 4px; }
      .badge { display: inline-block; background: #dcfce7; color: #166534; font-weight: 700; font-size: 12px; padding: 4px 12px; border-radius: 999px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; }
      .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
      .val { font-size: 14px; font-weight: 600; margin-top: 4px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; background: #eef2ff; padding: 12px 14px; }
      td { padding: 14px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
      .total-row { display: flex; justify-content: flex-end; margin-top: 20px; }
      .total-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 20px; min-width: 240px; display: flex; justify-content: space-between; align-items: center; }
      .total-amt { font-size: 22px; font-weight: 800; color: #4338ca; }
      .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
      .actions { text-align: center; margin-top: 20px; }
      .btn { background: #4f46e5; color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; font-size: 14px; }
      @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; border: none; } .actions { display: none; } }
    </style>
  </head>
  <body>
    <div class="sheet">
      <div class="top">
        <div>
          <div class="brand">${libName}</div>
          <div class="muted">${libAddress}</div>
          <div class="muted">Phone: ${libPhone}</div>
        </div>
        <div style="text-align: right;">
          <span class="badge">PAID</span>
          <div class="val" style="margin-top: 10px;">Invoice #${receiptNo}</div>
          <div class="muted">Date: ${issuedDate}</div>
        </div>
      </div>

      <div class="grid">
        <div>
          <div class="label">Billed To</div>
          <div class="val">${studentName}</div>
          <div class="muted">${memberCode}${studentEmail ? ` · ${studentEmail}` : ''}</div>
        </div>
        <div style="text-align: right;">
          <div class="label">Payment Details</div>
          <div class="val">Mode: ${paymentMode}</div>
          <div class="muted">Ref: ${paymentId}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Validity Period</th>
            <th style="text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${planName}</strong><br/><span class="muted">Study Hall Membership Subscription</span></td>
            <td>${validFrom} – ${validUntil}</td>
            <td style="text-align: right; font-weight: 700;">₹${amount}</td>
          </tr>
        </tbody>
      </table>

      <div class="total-row">
        <div class="total-box">
          <span class="label">Total Paid</span>
          <span class="total-amt">₹${amount}</span>
        </div>
      </div>

      <div class="footer">
        <span>Thank you for studying with ${libName}.</span>
        <span>Computer-generated receipt · No signature required</span>
      </div>
    </div>

    <div class="actions">
      <button class="btn" onclick="window.print()">Download PDF / Print Invoice</button>
    </div>
    <script>setTimeout(() => window.print(), 250);</script>
  </body>
</html>`;

  const win = window.open('', '_blank', 'width=820,height=900');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
