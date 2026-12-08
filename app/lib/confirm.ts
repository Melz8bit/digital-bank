import { Alert, Platform } from 'react-native';

/** "Are you sure?" that works on web too (react-native-web's Alert does nothing). */
export function confirm(title: string, message: string, confirmLabel = 'Yes'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
