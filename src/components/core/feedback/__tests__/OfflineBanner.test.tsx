import { setupListeners } from '@reduxjs/toolkit/query';
import { act, screen } from '@testing-library/react-native';
import OfflineBanner from '../OfflineBanner';
import { listenToNetwork } from '@/src/store/listenToNetwork';
import { makeHomeStore } from '@/src/test-utils/homeStore';
import { network } from '@/src/test-utils/fakeNetwork';
import { renderWithProviders } from '@/src/test-utils/render';

jest.mock('expo-network', () => require('@/src/test-utils/fakeNetwork').fakeExpoNetwork);

describe('OfflineBanner', () => {
  it('shows while the phone is offline and hides when the connection returns', () => {
    const store = makeHomeStore();
    const stopListening = setupListeners(store.dispatch, listenToNetwork);
    renderWithProviders(<OfflineBanner />, { store });

    expect(screen.queryByText("You're offline")).toBeNull();

    act(() => network.change(false));
    expect(screen.getByText("You're offline")).toBeOnTheScreen();

    act(() => network.change(true));
    expect(screen.queryByText("You're offline")).toBeNull();
    stopListening();
  });
});
