import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

export function resolveGatewayConfig(record) {
  const gateway = record?.paymentGateway || 'razorpay';
  const razorpayKeyId = record?.razorpayKeyId || env.razorpay.keyId || '';
  const razorpayKeySecret = record?.razorpayKeySecret || env.razorpay.keySecret || '';
  const cashfreeAppId = record?.cashfreeAppId || '';
  const cashfreeSecretKey = record?.cashfreeSecretKey || '';
  const cashfreeEnv = record?.cashfreeEnv === 'production' ? 'production' : 'sandbox';

  return {
    gateway,
    razorpayKeyId,
    razorpayKeySecret,
    cashfreeAppId,
    cashfreeSecretKey,
    cashfreeEnv,
  };
}

export async function createGatewayOrder({ config, amountInr, receiptNo, customer, notes }) {
  if (config.gateway === 'cashfree' && config.cashfreeAppId && config.cashfreeSecretKey) {
    const base =
      config.cashfreeEnv === 'production'
        ? 'https://api.cashfree.com/pg/orders'
        : 'https://sandbox.cashfree.com/pg/orders';

    const res = await fetch(base, {
      method: 'POST',
      headers: {
        'x-client-id': config.cashfreeAppId,
        'x-client-secret': config.cashfreeSecretKey,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: receiptNo,
        order_amount: Number(amountInr),
        order_currency: 'INR',
        customer_details: {
          customer_id: String(customer.id),
          customer_name: customer.name || 'Student',
          customer_email: customer.email || 'student@example.com',
          customer_phone: (customer.phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999',
        },
        order_note: notes?.description || 'Subscription Payment',
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.payment_session_id) {
      throw new Error(data.message || 'Cashfree order creation failed');
    }

    return {
      mode: 'cashfree',
      orderId: data.order_id || receiptNo,
      paymentSessionId: data.payment_session_id,
      cashfreeEnv: config.cashfreeEnv,
      amount: Number(amountInr) * 100,
      currency: 'INR',
    };
  }

  if (config.gateway === 'razorpay' && config.razorpayKeyId && config.razorpayKeySecret) {
    const rzp = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
    const order = await rzp.orders.create({
      amount: Number(amountInr) * 100,
      currency: 'INR',
      receipt: receiptNo,
      notes,
    });
    return {
      mode: 'razorpay',
      keyId: config.razorpayKeyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    };
  }

  if (env.nodeEnv === 'production') {
    throw new Error('Payment gateway credentials are not configured by Admin');
  }

  return {
    mode: 'sandbox',
    orderId: `order_dev_${crypto.randomBytes(6).toString('hex')}`,
    amount: Number(amountInr) * 100,
    currency: 'INR',
  };
}

export async function verifyGatewayPayment({ config, paymentMode, orderId, paymentId, signature }) {
  if (paymentMode === 'sandbox') {
    return { ok: true, paymentId: paymentId || `pay_dev_${crypto.randomBytes(5).toString('hex')}` };
  }

  if (paymentMode === 'razorpay') {
    if (!paymentId || !signature) {
      throw new Error('Missing Razorpay signature');
    }
    const expected = crypto
      .createHmac('sha256', config.razorpayKeySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    if (expected !== signature) {
      throw new Error('Invalid Razorpay payment signature');
    }
    return { ok: true, paymentId };
  }

  if (paymentMode === 'cashfree') {
    const base =
      config.cashfreeEnv === 'production'
        ? `https://api.cashfree.com/pg/orders/${orderId}`
        : `https://sandbox.cashfree.com/pg/orders/${orderId}`;
    const res = await fetch(base, {
      headers: {
        'x-client-id': config.cashfreeAppId,
        'x-client-secret': config.cashfreeSecretKey,
        'x-api-version': '2023-08-01',
      },
    });
    const data = await res.json();
    if (!res.ok || data.order_status !== 'PAID') {
      throw new Error('Cashfree payment not completed yet');
    }
    return { ok: true, paymentId: String(data.cf_order_id || orderId) };
  }

  throw new Error('Unsupported payment mode');
}
