import { Dimensions } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { renderWithProviders, screen, fireEvent } from '@/src/test-utils/render';
import BottomNavbar from '../bottomNavbar';

const ROUTE_NAMES = ['(home)', 'explore', 'library', 'profile', 'settings'];

// Expo Router hands the tab bar its state, navigateToTab and each tab's descriptor as props.
// We own none of them, so the test builds plain fakes and reads what the bar called.
const renderNavbar = (activeIndex = 0) => {
  const navigation = { navigateToTab: jest.fn(), reset: jest.fn() };
  const routes = ROUTE_NAMES.map((name) => ({ key: `${name}-key`, name }));
  const descriptors = Object.fromEntries(routes.map((r) => [r.key, { navigation: { reset: navigation.reset } }]));

  renderWithProviders(
    <BottomNavbar
      {...({ state: { index: activeIndex, routes }, descriptors, navigateToTab: navigation.navigateToTab } as unknown as BottomTabBarProps)}
    />
  );

  return navigation;
};

describe('BottomNavbar', () => {
  it('shows the label only on the active tab', () => {
    renderNavbar(0);

    expect(screen.getByText('Home')).toBeOnTheScreen();
    expect(screen.queryByText('Explore')).not.toBeOnTheScreen();
  });

  // Inactive tabs are icon only, so the label is the only name a screen reader has.
  it('announces every tab by name and marks only the active one selected', () => {
    renderNavbar(0);

    expect(screen.getByRole('button', { name: 'Home' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Explore' })).not.toBeSelected();
  });

  it('goes to a tab when it is tapped', () => {
    const navigation = renderNavbar(0);

    fireEvent.press(screen.getByRole('button', { name: 'Explore' }));

    expect(navigation.navigateToTab).toHaveBeenCalledWith('explore-key');
    expect(navigation.reset).not.toHaveBeenCalled();
  });

  it('resets every tab when the active tab is tapped again', () => {
    const navigation = renderNavbar(0);

    fireEvent.press(screen.getByRole('button', { name: 'Home' }));

    expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: '(home)' }] });
    expect(navigation.navigateToTab).not.toHaveBeenCalled();
  });

  describe('on an iPad', () => {
    const iPad = { width: 1024, height: 1366, scale: 2, fontScale: 1 };
    const iPhone = { width: 390, height: 844, scale: 3, fontScale: 1 };

    beforeEach(() => Dimensions.set({ window: iPad, screen: iPad }));
    afterEach(() => Dimensions.set({ window: iPhone, screen: iPhone }));

    it('shows every tab label, not only the active one', () => {
      renderNavbar(0);

      expect(screen.getByText('Home')).toBeOnTheScreen();
      expect(screen.getByText('Explore')).toBeOnTheScreen();
      expect(screen.getByText('Settings')).toBeOnTheScreen();
    });
  });
});
