import type { RetrievePaymentIntentResult } from '@stripe/stripe-react-native';

export const UNCONFIRMED_PAYMENT_MESSAGE =
  "We couldn't confirm your payment. If your card was charged, don't pay again. Email contact@stanleypaden.com.";

const CHARGED_STATUSES: string[] = ['Succeeded', 'Processing'];

export type ChargeState = 'charged' | 'not_charged' | 'unknown';

// The Payment Sheet keeps a failed confirm open, so closing it reports Canceled even when the card was charged
export async function readChargeState(
  retrievePaymentIntent: (clientSecret: string) => Promise<RetrievePaymentIntentResult>,
  clientSecret: string
): Promise<ChargeState> {
  const { paymentIntent, error } = await retrievePaymentIntent(clientSecret);
  if (error) return 'unknown';
  return CHARGED_STATUSES.includes(paymentIntent.status) ? 'charged' : 'not_charged';
}
