import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, space } from '@/constants/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

/**
 * Four dots and a 3×4 keypad. Calls onComplete as soon as the fourth digit is typed.
 * Tap-only, so it behaves the same on web and on a phone (no keyboard popping up).
 */
export function PinPad({
  value,
  onChange,
  onComplete,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: (pin: string) => void;
  disabled?: boolean;
}) {
  const press = (key: string) => {
    if (disabled) return;
    if (key === '⌫') {
      onChange(value.slice(0, -1));
      return;
    }
    if (value.length >= 4) return;
    const next = value + key;
    onChange(next);
    if (next.length === 4) onComplete(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.dots} accessibilityLabel={`${value.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i < value.length && styles.dotFilled]} />
        ))}
      </View>
      <View style={styles.grid}>
        {KEYS.map((key, i) =>
          key === '' ? (
            <View key={i} style={styles.key} />
          ) : (
            <Pressable
              key={i}
              onPress={() => press(key)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={key === '⌫' ? 'Delete' : key}
              style={({ pressed }) => [
                styles.key,
                styles.keyButton,
                pressed && styles.keyPressed,
                disabled && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.keyText}>{key}</Text>
            </Pressable>
          )
        )}
      </View>
    </View>
  );
}

const KEY = 72;

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.xl },
  dots: { flexDirection: 'row', gap: space.lg },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  dotFilled: { backgroundColor: colors.primary },
  grid: {
    width: KEY * 3 + space.lg * 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.lg,
  },
  key: { width: KEY, height: KEY, alignItems: 'center', justifyContent: 'center' },
  keyButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.line,
  },
  keyPressed: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  keyText: { fontFamily: fonts.heavy, fontSize: 28, color: colors.ink },
});
