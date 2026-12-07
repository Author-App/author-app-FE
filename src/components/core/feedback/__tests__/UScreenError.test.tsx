import { setupListeners } from '@reduxjs/toolkit/query';
import { act, screen } from '@testing-library/react-native';
import UScreenError from '../UScreenError';
import { listenToNetwork } from '@/src/store/listenToNetwork';
import { makeHomeStore } from '@/src/test-utils/homeStore';
import { network } from '@/src/test-utils/fakeNetwork';
import { renderWithProviders } from '@/src/test-utils/render';

jest.mock('expo-network', () => require('@/src/test-utils/fakeNetwork').fakeExpoNetwork);

describe('UScreenError', () => {
  it("says the phone is offline instead of the screen's own message, until the connection returns", () => {
    const store = makeHomeStore();
    const stopListening = setupListeners(store.dispatch, listenToNetwork);
    renderWithProviders(<UScreenError message="Unable to load book details. Please try again." />, { store });

    expect(screen.getByText('Unable to load book details. Please try again.')).toBeOnTheScreen();

    act(() => network.change(false));
    expect(screen.getByText("You're offline")).toBeOnTheScreen();
    expect(screen.queryByText('Unable to load book details. Please try again.')).toBeNull();

    act(() => network.change(true));
    expect(screen.getByText('Unable to load book details. Please try again.')).toBeOnTheScreen();
    stopListening();
  });
});
