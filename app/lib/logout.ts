import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { usePinStore } from '@/store/pinStore';
import { queryClient } from '@/lib/queryClient';

// Clearing the token flips the Stack.Protected guards in the root layout, which leaves the tabs.
// The (auth) group remembers its last screen (e.g. /join), so land on Login explicitly once the
// guard has switched. Shared by the Logout button and the automatic logout on an invalid session.
export function logout() {
  useAuthStore.getState().clearSession();
  usePinStore.getState().lock();
  queryClient.clear();
  setTimeout(() => {
    try {
      router.replace('/login');
    } catch {
      // Navigation not mounted yet (e.g. a request failing during startup): the guard handles it.
    }
  }, 0);
}
