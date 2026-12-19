function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openPrintableIdCard({ library, student, subscription }) {
  const libName = escapeHtml(library?.name || 'LibraFlow Reading Room');
  const libAddress = escapeHtml(library?.address || 'Open All 7 Days · AC Study Hall');
  const studentName = escapeHtml(student?.name || 'Student');
  const memberCode = escapeHtml(student?.memberCode || 'STU-000');
  const email = escapeHtml(student?.email || '');
  const phone = escapeHtml(student?.phone || '');
  const initials = escapeHtml((student?.name || 'ST').slice(0, 2).toUpperCase());
  const studyAccess = escapeHtml(student?.shift || 'Full Day Access');

  const isActive =
    subscription &&
    subscription.status === 'active' &&
    new Date(subscription.endsAt) >= new Date();

  const planName = escapeHtml(subscription?.planName || 'No Active Plan');
  const validUntil = subscription
    ? new Date(subscription.endsAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

  const logoUrl = `${window.location.origin}/logo.jpg`;

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Study ID Card - ${memberCode}</title>
    <style>
      * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #eef2ff; margin: 0; padding: 40px 20px; display: flex; flex-direction: column; align-items: center; }
      .id-card { width: 420px; border-radius: 24px; overflow: hidden; background: linear-gradient(135deg, #0f0d2e 0%, #1e1b4b 55%, #4338ca 100%); color: #fff; box-shadow: 0 24px 48px rgba(15, 13, 46, 0.28); border: 1px solid rgba(255,255,255,0.16); }
      .header { display: flex; align-items: center; justify-content: space-between; padding: 20px 22px 14px; border-bottom: 1px solid rgba(255,255,255,0.12); }
      .brand { display: flex; align-items: center; gap: 10px; }
      .brand img { width: 38px; height: 38px; border-radius: 10px; object-fit: cover; border: 1px solid rgba(255,255,255,0.25); }
      .brand-title { font-size: 14px; font-weight: 800; letter-spacing: 0.02em; }
      .brand-sub { font-size: 10px; color: #c7d2fe; text-transform: uppercase; letter-spacing: 0.08em; }
      .status { font-size: 10px; font-weight: 800; padding: 5px 10px; border-radius: 999px; letter-spacing: 0.06em; background: ${isActive ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.22)'}; color: ${isActive ? '#a7f3d0' : '#fde68a'}; border: 1px solid ${isActive ? 'rgba(16,185,129,0.4)' : 'rgba(245,158,11,0.4)'}; }
      .profile { display: flex; align-items: center; gap: 16px; padding: 20px 22px 16px; }
      .avatar { width: 62px; height: 62px; border-radius: 18px; background: linear-gradient(135deg, #6366f1, #f59e0b); display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 800; color: #fff; flex-shrink: 0; border: 2px solid rgba(255,255,255,0.3); }
      .name { font-size: 20px; font-weight: 800; line-height: 1.2; }
      .code { font-size: 12px; font-weight: 700; color: #fcd34d; margin-top: 3px; letter-spacing: 0.06em; }
      .meta { font-size: 11px; color: #c7d2fe; margin-top: 2px; }
      .details { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 0 22px; padding: 14px 16px; border-radius: 16px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.12); }
      .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #c7d2fe; font-weight: 700; }
      .val { font-size: 13px; font-weight: 700; margin-top: 2px; }
      .barcode-strip { margin: 16px 22px 20px; padding: 10px 14px; border-radius: 14px; background: #fff; color: #0f172a; display: flex; align-items: center; justify-content: space-between; }
      .bars { display: flex; align-items: center; gap: 2px; height: 26px; }
      .bar { background: #0f0d2e; height: 100%; border-radius: 1px; }
      .footer-note { font-size: 10px; font-weight: 700; color: #312e81; text-align: right; }
      .actions { margin-top: 22px; }
      .btn { background: #4f46e5; color: #fff; border: none; padding: 11px 22px; border-radius: 12px; font-weight: 700; font-size: 13px; cursor: pointer; box-shadow: 0 8px 20px rgba(79,70,229,0.28); }
      @media print { body { background: #fff; padding: 20px; } .actions { display: none; } .id-card { box-shadow: none; } }
    </style>
  </head>
  <body>
    <div class="id-card">
      <div class="header">
        <div class="brand">
          <img src="${logoUrl}" alt="Logo" />
          <div>
            <div class="brand-title">${libName}</div>
            <div class="brand-sub">Official Study Pass</div>
          </div>
        </div>
        <span class="status">${isActive ? 'ACTIVE PASS' : 'INACTIVE'}</span>
      </div>

      <div class="profile">
        <div class="avatar">${initials}</div>
        <div>
          <div class="name">${studentName}</div>
          <div class="code">${memberCode}</div>
          <div class="meta">${email}${phone ? ` · ${phone}` : ''}</div>
        </div>
      </div>

      <div class="details">
        <div>
          <div class="lbl">Membership Plan</div>
          <div class="val">${planName}</div>
        </div>
        <div>
          <div class="lbl">Valid Until</div>
          <div class="val">${validUntil}</div>
        </div>
        <div>
          <div class="lbl">Study Access</div>
          <div class="val">${studyAccess}</div>
        </div>
        <div>
          <div class="lbl">Campus</div>
          <div class="val" style="font-size: 11px;">${libAddress}</div>
        </div>
      </div>

      <div class="barcode-strip">
        <div class="bars">
          ${[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2]
            .map((w) => `<span class="bar" style="width:${w}px"></span>`)
            .join('')}
        </div>
        <div class="footer-note">
          <div>ID: ${memberCode}</div>
          <div style="font-size: 9px; color: #64748b;">Verified Digital Member</div>
        </div>
      </div>
    </div>

    <div class="actions">
      <button class="btn" onclick="window.print()">Download PDF / Print ID Card</button>
    </div>
    <script>setTimeout(() => window.print(), 250);</script>
  </body>
</html>`;

  const win = window.open('', '_blank', 'width=560,height=680');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
