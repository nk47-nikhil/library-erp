function loadScript(src) {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve(true);
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export async function runGatewayCheckout({
  order,
  title,
  description,
  customer,
  onVerified,
  onSandbox,
  onError,
}) {
  if (order.mode === 'sandbox') {
    onSandbox?.(order);
    return;
  }

  if (order.mode === 'cashfree') {
    const ok = await loadScript('https://sdk.cashfree.com/js/v3/cashfree.js');
    if (!ok || !window.Cashfree) {
      onError?.('Could not load Cashfree checkout');
      return;
    }
    const cashfree = window.Cashfree({
      mode: order.cashfreeEnv === 'production' ? 'production' : 'sandbox',
    });
    const result = await cashfree.checkout({
      paymentSessionId: order.paymentSessionId,
      redirectTarget: '_modal',
    });
    if (result?.error) {
      onError?.(result.error.message || 'Cashfree payment cancelled');
      return;
    }
    await onVerified({ razorpayOrderId: order.orderId });
    return;
  }

  if (order.mode === 'razorpay') {
    const ok = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!ok || !window.Razorpay) {
      onError?.('Could not load Razorpay checkout');
      return;
    }
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: title,
      description,
      order_id: order.orderId,
      prefill: customer,
      theme: { color: '#4f46e5' },
      handler: async (res) => {
        await onVerified({
          razorpayOrderId: res.razorpay_order_id,
          razorpayPaymentId: res.razorpay_payment_id,
          razorpaySignature: res.razorpay_signature,
        });
      },
    });
    rzp.open();
  }
}
