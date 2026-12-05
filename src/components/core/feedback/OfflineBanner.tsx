import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack } from 'tamagui';

import UText from '@/src/components/core/text/uText';
import { useIsOnline } from '@/src/hooks/useIsOnline';

/** Full-width strip under the status bar. It sits in the layout, so it pushes the screen down. */
export default function OfflineBanner() {
  const isOnline = useIsOnline();
  const { top } = useSafeAreaInsets();

  if (isOnline) return null;

  return (
    <XStack
      pt={top}
      pb={6}
      jc="center"
      bg="#2D0A0A"
      borderBottomWidth={1}
      borderBottomColor="rgba(255,60,60,0.35)"
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <UText variant="body-s" color="$textPrimary">
        You're offline
      </UText>
    </XStack>
  );
}
