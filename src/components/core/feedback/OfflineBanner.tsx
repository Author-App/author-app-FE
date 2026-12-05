import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack } from 'tamagui';

import UText from '@/src/components/core/text/uText';
import { useAppSelector } from '@/src/store/hooks';

export default function OfflineBanner() {
  // RTK Query's own flag, set by listenToNetwork, so the banner and the refetch never disagree
  const isOnline = useAppSelector((state) => state.homeApi.config.online);
  const { top } = useSafeAreaInsets();

  if (isOnline) return null;

  return (
    <XStack style={[styles.host, { top: top + 8 }]} pointerEvents="none">
      <XStack
        px={14}
        py={6}
        br={999}
        borderWidth={1}
        bg="rgba(45,10,10,0.85)"
        borderColor="rgba(255,60,60,0.35)"
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <UText variant="body-s" color="$textPrimary">
          You're offline
        </UText>
      </XStack>
    </XStack>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
