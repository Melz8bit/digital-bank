import { Platform, Share } from 'react-native';

// The web app's address, for links made on a phone. On the web, the page's own origin.
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://bank.8bitcode.net';

export function inviteLink(code: string) {
  const origin = Platform.OS === 'web' ? window.location.origin : WEB_URL;
  return `${origin}/join?code=${code}`;
}

export function prettyCode(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Copies the link on web; opens the share sheet on a phone. Returns true when copied. */
export async function shareInvite(code: string, message: string): Promise<boolean> {
  const link = inviteLink(code);
  if (Platform.OS === 'web') {
    await navigator.clipboard?.writeText(link);
    return true;
  }
  await Share.share({ message: `${message}\n${link}` });
  return false;
}
