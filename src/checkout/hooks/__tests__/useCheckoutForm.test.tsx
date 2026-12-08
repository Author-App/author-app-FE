import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { setupListeners } from '@reduxjs/toolkit/query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import { useCheckoutForm } from '../useCheckoutForm';
import { listenToNetwork } from '@/src/store/listenToNetwork';
import { network } from '@/src/test-utils/fakeNetwork';
import { makePrintStore } from '@/src/test-utils/printStore';
import type { ShippingAddress } from '@/src/types/api/print.types';

jest.mock('expo-network', () => require('@/src/test-utils/fakeNetwork').fakeExpoNetwork);
jest.mock('@stripe/stripe-react-native', () => ({
  useStripe: () => ({ initPaymentSheet: jest.fn(), presentPaymentSheet: jest.fn() }),
}));

const savedAddress: ShippingAddress = {
  countryCode: 'US',
  firstName: 'Ada',
  lastName: 'Lovelace',
  street1: '1 Main St',
  city: 'Springfield',
  stateCode: 'MO',
  postcode: '65801',
  phone: '+15555550100',
  email: 'ada@example.com',
};

const mockQuote = () => {
  const fetchMock = jest.fn(async () =>
    new Response(
      JSON.stringify({
        status: 'success',
        data: { bookId: 'book-1', title: 'The Box', amountCents: 2599, currency: 'USD', luluTotalCostInclTax: '25.99' },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

// Longer than the slowest quote debounce (800 ms)
const pastDebounce = () => act(() => new Promise((resolve) => setTimeout(resolve, 900)));

describe('checkout offline', () => {
  let stopListening: () => void;

  const renderCheckoutForm = () => {
    const store = makePrintStore();
    stopListening = setupListeners(store.dispatch, listenToNetwork);
    return renderHook(() => useCheckoutForm({ bookId: 'book-1' }), {
      wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>,
    }).result;
  };

  beforeEach(() => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(JSON.stringify(savedAddress));
  });

  afterEach(() => stopListening());

  it('asks for no price offline, then gets one as soon as the connection returns', async () => {
    const fetchMock = mockQuote();
    const result = renderCheckoutForm();
    act(() => network.change(false));
    await waitFor(() => expect(result.current.values.firstName).toBe('Ada'));

    await pastDebounce();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.canPay).toBe(false);

    act(() => network.change(true));

    await waitFor(() => expect(result.current.canPay).toBe(true), { timeout: 2000 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('blocks Pay when the connection drops after the price is shown', async () => {
    mockQuote();
    const result = renderCheckoutForm();
    await waitFor(() => expect(result.current.canPay).toBe(true), { timeout: 2000 });

    act(() => network.change(false));

    expect(result.current.isOnline).toBe(false);
    expect(result.current.canPay).toBe(false);
  });
});
