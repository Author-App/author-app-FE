import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { act, renderHook } from '@testing-library/react-native';

import { useBookPurchase } from '../useBookPurchase';
import { ordersApi } from '@/src/store/api/ordersApi';
import authSlice from '@/src/store/slices/authSlice';
import { UNCONFIRMED_PAYMENT_MESSAGE } from '@/src/services/payment.service';

// Stripe is a third-party SDK: the boundary we fake. Each test sets what the sheet returns.
const mockInitPaymentSheet = jest.fn();
const mockPresentPaymentSheet = jest.fn();
const mockRetrievePaymentIntent = jest.fn();
jest.mock('@stripe/stripe-react-native', () => ({
  useStripe: () => ({
    initPaymentSheet: mockInitPaymentSheet,
    presentPaymentSheet: mockPresentPaymentSheet,
    retrievePaymentIntent: mockRetrievePaymentIntent,
  }),
}));

const canceled = { error: { code: 'Canceled', message: 'The payment flow has been canceled' } };
const paymentIntent = (status: string) => ({ paymentIntent: { status } });

type Reply = { status?: number; body: unknown } | 'offline';

const orderReply: Reply = {
  body: { status: 'success', data: { id: 'order-1', amount: 999, currency: 'USD', status: 'created', clientSecret: 'pi_secret' } },
};
const verifyReply = (status: string): Reply => ({ body: { status: 'success', data: { orderId: 'order-1', status } } });

// Answers /orders with `order`, and each verify call with the next entry of `verifies` (the last one repeats)
const mockFetch = (verifies: Reply[], order: Reply = orderReply) => {
  let verifyCalls = 0;
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = (input as Request).url;
    const reply = url.endsWith('/verify-payment') ? verifies[Math.min(verifyCalls++, verifies.length - 1)] : order;
    if (reply === 'offline') throw new TypeError('Network request failed');
    return new Response(JSON.stringify(reply.body), {
      status: reply.status ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
};

const makeStore = () =>
  configureStore({
    reducer: { auth: authSlice, [ordersApi.reducerPath]: ordersApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(ordersApi.middleware),
  });

let store: ReturnType<typeof makeStore>;

const renderPurchase = () => {
  store = makeStore();
  const onSuccess = jest.fn();
  const onError = jest.fn();
  const hook = renderHook(() => useBookPurchase({ onSuccess, onError }), {
    wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>,
  });
  return { ...hook, onSuccess, onError };
};

beforeEach(() => {
  mockInitPaymentSheet.mockResolvedValue({});
  mockPresentPaymentSheet.mockResolvedValue({});
  mockRetrievePaymentIntent.mockResolvedValue(paymentIntent('RequiresPaymentMethod'));
});

// Clears RTK Query's cache timers, or Jest waits on them after the run
afterEach(() => {
  store?.dispatch(ordersApi.util.resetApiState());
});

describe('useBookPurchase', () => {
  it('unlocks the book once the server reports it paid', async () => {
    mockFetch([verifyReply('paid')]);
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onSuccess).toHaveBeenCalledWith(true);
    expect(onError).not.toHaveBeenCalled();
  });

  it('shows an error when the server reports the payment failed', async () => {
    mockFetch([verifyReply('failed')]);
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onError).toHaveBeenCalledWith('Payment failed');
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows nothing when the user closes the sheet and Stripe has not charged the card', async () => {
    mockFetch([verifyReply('paid')]);
    mockPresentPaymentSheet.mockResolvedValue(canceled);
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('unlocks the book when the user closes the sheet after Stripe charged the card', async () => {
    // A confirm that lost its answer stays in the sheet; closing it then says Canceled
    mockFetch([verifyReply('paid')]);
    mockPresentPaymentSheet.mockResolvedValue(canceled);
    mockRetrievePaymentIntent.mockResolvedValue(paymentIntent('Succeeded'));
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onSuccess).toHaveBeenCalledWith(true);
    expect(onError).not.toHaveBeenCalled();
  });

  it('unlocks the book when the sheet reports a failure but Stripe charged the card', async () => {
    mockFetch([verifyReply('paid')]);
    mockPresentPaymentSheet.mockResolvedValue({ error: { code: 'Failed', message: 'An error occurred' } });
    mockRetrievePaymentIntent.mockResolvedValue(paymentIntent('Succeeded'));
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onSuccess).toHaveBeenCalledWith(true);
    expect(onError).not.toHaveBeenCalled();
  });

  it("warns against paying again when the sheet closes and Stripe can't be asked", async () => {
    mockFetch([verifyReply('paid')]);
    mockPresentPaymentSheet.mockResolvedValue(canceled);
    mockRetrievePaymentIntent.mockResolvedValue({ error: { code: 'Unknown', message: 'The Internet connection appears to be offline.' } });
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onError).toHaveBeenCalledWith(UNCONFIRMED_PAYMENT_MESSAGE);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows an error and never opens the sheet when the order cannot be created', async () => {
    mockFetch([verifyReply('paid')], { status: 500, body: { message: 'Server error' } });
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    // Current behaviour: the server's own message is lost, an RTK error is not an Error
    expect(onError).toHaveBeenCalledWith('Purchase failed');
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockPresentPaymentSheet).not.toHaveBeenCalled();
  });

  it('reports a charged card as unconfirmed, not failed, when the connection drops while confirming', async () => {
    mockFetch(['offline']);
    const { result, onSuccess, onError } = renderPurchase();

    await act(() => result.current.purchase('book-1'));

    expect(onSuccess).toHaveBeenCalledWith(false);
    expect(onError).not.toHaveBeenCalled();
  });

  describe('while the server confirms the payment', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('stays busy between polls, so Buy cannot be tapped twice', async () => {
      mockFetch([verifyReply('pending'), verifyReply('paid')]);
      const { result, onSuccess } = renderPurchase();

      let purchasing!: Promise<void>;
      await act(async () => {
        purchasing = result.current.purchase('book-1');
      });
      // Halfway through the 2 second wait, no request is in flight
      await act(() => jest.advanceTimersByTimeAsync(1000));
      expect(result.current.isPurchasing).toBe(true);

      await act(() => jest.advanceTimersByTimeAsync(1000));
      await act(() => purchasing);
      expect(onSuccess).toHaveBeenCalled();
      expect(result.current.isPurchasing).toBe(false);
    });

    it('reports a charged card as unconfirmed, not failed, when confirmation times out', async () => {
      // The money rule: once the card is charged, never tell the user it failed
      mockFetch([verifyReply('pending')]);
      const { result, onSuccess, onError } = renderPurchase();

      let purchasing!: Promise<void>;
      await act(async () => {
        purchasing = result.current.purchase('book-1');
      });
      await act(() => jest.advanceTimersByTimeAsync(10 * 2000));
      await act(() => purchasing);

      expect(onSuccess).toHaveBeenCalledWith(false);
      expect(onError).not.toHaveBeenCalled();
    });
  });
});
