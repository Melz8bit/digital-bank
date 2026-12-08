import { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow, space } from '@/constants/theme';

/** Text in the app font. Use `variant` for headings. */
export function AppText({
  children,
  variant = 'body',
  style,
  numberOfLines,
}: {
  children: ReactNode;
  variant?: 'title' | 'heading' | 'body' | 'label' | 'muted' | 'small';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text style={[textStyles[variant], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

/** A full-height page. `scroll` for forms and long content. */
export function Screen({
  children,
  scroll = false,
  centered = false,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const inner = [styles.screenInner, centered && styles.centered, style];
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[inner, { flexGrow: 1 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.maxWidth}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[inner, { flex: 1 }]}>
          <View style={[styles.maxWidth, { flex: 1 }, centered && styles.centered]}>
            {children}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type ButtonVariant = 'primary' | 'deposit' | 'spend' | 'secondary' | 'danger' | 'ghost';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}) {
  const v = buttonVariants[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={22} color={v.fg} /> : null}
          <Text style={[styles.buttonText, { color: v.fg }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
  deposit: { bg: colors.deposit, fg: colors.white, border: colors.deposit },
  spend: { bg: colors.spend, fg: colors.white, border: colors.spend },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.line },
  danger: { bg: colors.surface, fg: colors.danger, border: colors.spendSoft },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
};

export function Field({
  label,
  hint,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextInputProps & { label: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        placeholderTextColor="#B3ABC2"
        accessibilityLabel={label}
        {...inputProps}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, noWebOutline, focused && styles.inputFocused, style]}
      />
      {hint ? <AppText variant="small">{hint}</AppText> : null}
    </View>
  );
}

// The browser's own focus ring clashes with the rounded border; the border color shows focus instead.
export const noWebOutline =
  Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : null;

/** A rounded pill. `color` tints it when selected (used for per-kid chips). */
export function Chip({
  label,
  selected,
  onPress,
  color = colors.ink,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { borderColor: selected ? color : colors.line },
        selected && { backgroundColor: color },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? colors.white : colors.ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ErrorText({ error }: { error?: { message: string } | string | null }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message;
  return (
    <View style={styles.errorBox}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function SuccessText({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.successBox}>
      <Text style={styles.successText}>{message}</Text>
    </View>
  );
}

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <Screen centered>
      <ActivityIndicator color={colors.primary} size="large" />
      <AppText variant="muted" style={{ marginTop: space.md }}>
        {label}
      </AppText>
    </Screen>
  );
}

const textStyles = StyleSheet.create({
  title: { fontFamily: fonts.black, fontSize: 28, color: colors.ink },
  heading: { fontFamily: fonts.heavy, fontSize: 19, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  muted: { fontFamily: fonts.regular, fontSize: 15, color: colors.inkSoft },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenInner: { padding: space.xl, gap: space.lg },
  // Keeps phone-shaped layouts readable on a wide desktop browser.
  maxWidth: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.lg },
  centered: { justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    ...shadow,
  },
  button: {
    minHeight: 52,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  buttonText: { fontFamily: fonts.heavy, fontSize: 17 },
  field: { gap: 6 },
  input: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
  },
  inputFocused: { borderColor: colors.primary },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  chipText: { fontFamily: fonts.heavy, fontSize: 15 },
  errorBox: {
    backgroundColor: colors.spendSoft,
    borderRadius: radius.sm,
    padding: space.md,
  },
  errorText: { fontFamily: fonts.bold, color: colors.danger, fontSize: 15 },
  successBox: {
    backgroundColor: colors.depositSoft,
    borderRadius: radius.sm,
    padding: space.md,
  },
  successText: { fontFamily: fonts.bold, color: colors.deposit, fontSize: 15 },
});
