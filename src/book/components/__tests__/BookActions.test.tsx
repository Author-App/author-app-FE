import { setupListeners } from '@reduxjs/toolkit/query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BookActions } from '../BookActions';
import { listenToNetwork } from '@/src/store/listenToNetwork';
import { network } from '@/src/test-utils/fakeNetwork';
import { makeHomeStore } from '@/src/test-utils/homeStore';
import { renderWithProviders } from '@/src/test-utils/render';
import type { BookResponse } from '@/src/types/api/library.types';

jest.mock('expo-network', () => require('@/src/test-utils/fakeNetwork').fakeExpoNetwork);
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const ebook = { id: 'book-1', type: 'ebook', price: 9.99, currency: 'USD' } as BookResponse;
const printBook = { id: 'book-2', type: 'paperback', price: 19.99, currency: 'USD' } as BookResponse;

describe('BookActions', () => {
  let stopListening: () => void;
  const onPurchase = jest.fn();
  const onStartReading = jest.fn();

  const renderActions = (book: BookResponse, hasAccess = false) => {
    const store = makeHomeStore();
    stopListening = setupListeners(store.dispatch, listenToNetwork);
    renderWithProviders(
      <BookActions book={book} hasAccess={hasAccess} onPurchase={onPurchase} onStartReading={onStartReading} />,
      { store }
    );
  };

  afterEach(() => stopListening());

  it('buys a book while online', () => {
    renderActions(ebook);

    fireEvent.press(screen.getByRole('button', { name: 'Buy' }));

    expect(onPurchase).toHaveBeenCalledTimes(1);
  });

  it('disables Buy while offline', () => {
    renderActions(ebook);
    act(() => network.change(false));

    fireEvent.press(screen.getByRole('button', { name: 'Buy' }));

    expect(screen.getByRole('button', { name: 'Buy' })).toBeDisabled();
    expect(onPurchase).not.toHaveBeenCalled();
  });

  it('still opens an owned book while offline', () => {
    renderActions(ebook, true);
    act(() => network.change(false));

    fireEvent.press(screen.getByRole('button', { name: 'Read Now' }));

    expect(onStartReading).toHaveBeenCalledTimes(1);
  });

  it('still opens print checkout while offline, which says so itself', () => {
    renderActions(printBook);
    act(() => network.change(false));

    fireEvent.press(screen.getByRole('button', { name: 'Order' }));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/(app)/checkout/[bookId]', params: { bookId: 'book-2' } });
  });
});
