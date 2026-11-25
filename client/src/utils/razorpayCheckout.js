/**
 * Razorpay Checkout Utility for SmartQ
 *
 * Dynamically loads the official Razorpay script and initializes the Checkout Modal.
 * Never stores or transmits card numbers or sensitive payment secrets.
 */

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const existingScript = document.getElementById('razorpay-checkout-script');
    if (existingScript && window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.id = 'razorpay-checkout-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Launches the Razorpay Checkout flow
 */
export const openRazorpayModal = async ({
  order,
  customerDetails = {},
  onSuccess,
  onDismiss,
  onError,
}) => {
  const isLoaded = await loadRazorpayScript();
  if (!isLoaded || !window.Razorpay) {
    onError?.('Failed to load Razorpay payment gateway. Please check your internet connection.');
    return;
  }

  const razorpayKey = order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
  if (!razorpayKey) {
    onError?.('Razorpay Key ID is not configured.');
    return;
  }

  const options = {
    key: razorpayKey,
    amount: order.amount, // in paise
    currency: order.currency || 'INR',
    name: 'SmartQ Platform',
    description: order.description || 'Subscription & Token Management',
    order_id: order.orderId,
    prefill: {
      name: customerDetails.name || '',
      email: customerDetails.email || '',
      contact: customerDetails.phone || '',
    },
    theme: {
      color: '#4f46e5', // Primary SmartQ Indigo
    },
    handler: function (response) {
      // response contains razorpay_payment_id, razorpay_order_id, razorpay_signature
      onSuccess?.(response);
    },
    modal: {
      ondismiss: function () {
        onDismiss?.();
      },
    },
  };

  try {
    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (response) {
      onError?.(response.error?.description || 'Payment was declined or failed.');
    });
    rzp.open();
  } catch (err) {
    console.error('Error opening Razorpay modal:', err);
    onError?.(err.message || 'Unable to open payment window.');
  }
};
