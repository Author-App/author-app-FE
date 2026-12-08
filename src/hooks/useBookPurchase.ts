import { useCallback, useRef, useEffect, useState } from 'react';
import { useStripe } from '@stripe/stripe-react-native';
import { useLazyVerifyPaymentQuery, useCreateOrderMutation } from '@/src/store/api/ordersApi';
import { sentryService } from '@/src/services/sentry';
import { readChargeState, UNCONFIRMED_PAYMENT_MESSAGE } from '@/src/services/payment.service';
import type { PaymentStatus } from '@/src/types/api/orders.types';

const VERIFICATION_POLL_INTERVAL = 2000;
const MAX_VERIFICATION_ATTEMPTS = 10;

interface UseBookPurchaseOptions {
  /** `isConfirmed` is false when the card was charged but the server has not confirmed it yet */
  onSuccess?: (isConfirmed: boolean) => void;
  onError?: (message: string) => void;
}

interface UseBookPurchaseReturn {
  isPurchasing: boolean;
  purchase: (bookId: string) => Promise<void>;
}

/**
 * Hook for handling book purchases via Stripe Payment Sheet.
 * 
 * Flow:
 * 1. Create order → get clientSecret
 * 2. Initialize & present Payment Sheet
 * 3. On success → verify payment on backend
 * 4. Trigger callback when verified
 */
export function useBookPurchase(options: UseBookPurchaseOptions = {}): UseBookPurchaseReturn {
  const { onSuccess, onError } = options;

  // Refs for callbacks to avoid re-renders and stale closures
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  // Stripe
  const { initPaymentSheet, presentPaymentSheet, retrievePaymentIntent } = useStripe();

  // RTK Query
  const [createOrder] = useCreateOrderMutation();
  const [verifyPayment] = useLazyVerifyPaymentQuery();
  // Covers the whole flow, including the waits between polls, so Buy cannot be tapped twice
  const [isPurchasing, setIsPurchasing] = useState(false);

  // Verify payment with polling
  const pollPaymentVerification = useCallback(async (orderId: string): Promise<PaymentStatus> => {
    let attempts = 0;

    while (attempts < MAX_VERIFICATION_ATTEMPTS) {
      const result = await verifyPayment(orderId).unwrap();
      const status = result.data.status;

      if (status === 'succeeded' || status === 'paid') {
        return status;
      }

      if (status === 'failed') {
        throw new Error('Payment failed');
      }

      // Still pending, wait and retry
      attempts++;
      await new Promise(resolve => setTimeout(resolve, VERIFICATION_POLL_INTERVAL));
    }

    throw new Error('Payment verification timed out');
  }, [verifyPayment]);

  // Main purchase function
  const purchase = useCallback(async (bookId: string) => {
    // Track payment start
    sentryService.trackPaymentStep('start', { bookId });
    setIsPurchasing(true);

    try {
      // 1. Create order
      sentryService.trackPaymentStep('create_order', { bookId });
      const { data } = await createOrder({ bookId }).unwrap();
      const { id: orderId, clientSecret } = data;

      if (!clientSecret) {
        throw new Error('Payment not configured');
      }

      // 2. Initialize Payment Sheet
      sentryService.trackPaymentStep('init_payment_sheet', { bookId, orderId });
      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: 'Stanley Paden',
      });

      if (initError) {
        sentryService.captureStripeError(initError, 'init_payment_sheet', { bookId, orderId });
        throw new Error(initError.message);
      }

      // 3. Present Payment Sheet
      sentryService.trackPaymentStep('present_payment_sheet', { bookId, orderId });
      const { error: paymentError } = await presentPaymentSheet();

      if (paymentError) {
        const isCanceled = paymentError.code === 'Canceled';
        if (!isCanceled) sentryService.captureStripeError(paymentError, 'present_payment_sheet', { bookId, orderId });
        const chargeState = await readChargeState(retrievePaymentIntent, clientSecret);
        if (chargeState === 'unknown') throw new Error(UNCONFIRMED_PAYMENT_MESSAGE);
        if (chargeState === 'not_charged') {
          if (isCanceled) {
            sentryService.trackPaymentStep('cancelled', { bookId, orderId });
            return;
          }
          throw new Error(paymentError.message);
        }
      }

      // 4. Verify payment on backend
      sentryService.trackPaymentStep('verify_payment', { bookId, orderId });
      // The card is charged now. Only a definite "failed" from the server is an error.
      let isConfirmed = true;
      try {
        await pollPaymentVerification(orderId);
      } catch (verifyError) {
        if (verifyError instanceof Error && verifyError.message === 'Payment failed') throw verifyError;
        isConfirmed = false;
        sentryService.capturePaymentError(verifyError, 'verify_payment', { bookId, orderId });
      }

      // 5. Success!
      sentryService.trackPaymentStep('success', { bookId, orderId });
      onSuccessRef.current?.(isConfirmed);

    } catch (error) {
      sentryService.capturePaymentError(error, 'error', { bookId });
      const message = error instanceof Error ? error.message : 'Purchase failed';
      onErrorRef.current?.(message);
    } finally {
      setIsPurchasing(false);
    }
  }, [createOrder, initPaymentSheet, presentPaymentSheet, retrievePaymentIntent, pollPaymentVerification]);

  return {
    isPurchasing,
    purchase,
  };
}
