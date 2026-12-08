// One place for the app's look: warm, bright and rounded, made for kids but easy for parents.

export const colors = {
  background: '#FFF8EC', // warm cream
  surface: '#FFFFFF',
  ink: '#2B2340', // main text: a soft near-black with a purple tint
  inkSoft: '#6B6480',
  line: '#EDE4D3',
  primary: '#6C5CE7', // friendly violet for main buttons
  primarySoft: '#ECE9FD',
  sunshine: '#FFD166',
  deposit: '#0E9F6E',
  depositSoft: '#DDF7EC',
  spend: '#E5484D',
  spendSoft: '#FDE7E8',
  danger: '#D93036',
  white: '#FFFFFF',
} as const;

export const fonts = {
  regular: 'Nunito_500Medium',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// A soft drop shadow that works on web (boxShadow) and native (elevation / shadow*).
export const shadow = {
  shadowColor: '#2B2340',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

/** Avatars predate the emoji picker: old rows store 'default'. */
export function avatarEmoji(avatar: string) {
  return avatar === 'default' ? '🐷' : avatar;
}

export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
