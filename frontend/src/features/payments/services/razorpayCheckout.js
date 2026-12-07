const RAZORPAY_CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let pendingScriptPromise = null;

/**
 * Dynamically load Razorpay's official Checkout.js SDK on demand without blocking initial page render.
 */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout is only available in a browser.'));
  }
  if (typeof window.Razorpay === 'function') {
    return Promise.resolve(window.Razorpay);
  }
  if (pendingScriptPromise) {
    return pendingScriptPromise;
  }

  pendingScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`);
    if (existing) {
      if (existing.dataset.rzpState === 'error' || existing.dataset.rzpState === 'loaded') {
        existing.remove();
      } else {
        existing.addEventListener(
          'load',
          () => {
            pendingScriptPromise = null;
            if (typeof window.Razorpay === 'function') {
              resolve(window.Razorpay);
            } else {
              reject(
                new Error('Razorpay Checkout SDK loaded without initializing window.Razorpay.')
              );
            }
          },
          { once: true }
        );
        existing.addEventListener(
          'error',
          () => {
            pendingScriptPromise = null;
            existing.remove();
            reject(new Error('Unable to load Razorpay Checkout script. Check network connectivity.'));
          },
          { once: true }
        );
        return;
      }
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      script.dataset.rzpState = 'loaded';
      pendingScriptPromise = null;
      if (typeof window.Razorpay === 'function') {
        resolve(window.Razorpay);
      } else {
        reject(new Error('Razorpay Checkout SDK loaded without initializing window.Razorpay.'));
      }
    };
    script.onerror = () => {
      script.dataset.rzpState = 'error';
      pendingScriptPromise = null;
      script.remove();
      reject(new Error('Unable to load Razorpay Checkout script. Check network connectivity.'));
    };
    document.body.appendChild(script);
  });

  return pendingScriptPromise;
}

/**
 * Open Razorpay Checkout modal for a server-created order.
 * Resolves only with Razorpay callback signature payload; caller MUST verify via backend API.
 */
export async function openRazorpayCheckout(orderData) {
  const RazorpayConstructor = await loadRazorpayScript();

  return new Promise((resolve, reject) => {
    let settled = false;

    const rzp = new RazorpayConstructor({
      key: orderData.razorpayKeyId,
      amount: orderData.amountInPaise,
      currency: orderData.currency || 'INR',
      name: orderData.companyName || 'Friendship IT Services',
      description: orderData.description || 'Invoice / Service Payment',
      order_id: orderData.razorpayOrderId,
      prefill: {
        name: orderData.customerName || undefined,
        email: orderData.customerEmail || undefined,
        contact: orderData.customerPhone || undefined,
      },
      theme: {
        color: '#1769AA',
      },
      handler: (response) => {
        if (settled) return;
        settled = true;
        resolve({
          razorpay_order_id: response?.razorpay_order_id || orderData.razorpayOrderId,
          razorpay_payment_id: response?.razorpay_payment_id || '',
          razorpay_signature: response?.razorpay_signature || '',
        });
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          const cancelError = new Error('Payment checkout was cancelled before completion.');
          cancelError.code = 'CHECKOUT_CANCELLED';
          reject(cancelError);
        },
      },
    });

    if (typeof rzp.on === 'function') {
      rzp.on('payment.failed', (failureEvent) => {
        if (settled) return;
        settled = true;
        const errInfo = failureEvent?.error || {};
        const failureError = new Error(
          errInfo.description || errInfo.reason || 'Payment failed at Razorpay gateway.'
        );
        failureError.code = 'PAYMENT_FAILED';
        failureError.gatewayCode = errInfo.code || null;
        reject(failureError);
      });
    }

    rzp.open();
  });
}
