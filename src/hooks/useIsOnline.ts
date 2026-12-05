import { useAppSelector } from '@/src/store/hooks';

// Every API slice holds the same flag, set by listenToNetwork; homeApi is the one every store has
export const useIsOnline = () => useAppSelector((state) => state.homeApi.config.online);
