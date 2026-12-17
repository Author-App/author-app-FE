import BottomNavTabLayout from '@/src/navigations/bottomNavTabLayout';

// Expo Router 58 removed the initialRouteName prop on Tabs
export const unstable_settings = { initialRouteName: '(home)' };

export default function TabsLayout() {
  return (
    <BottomNavTabLayout />
  );
}
