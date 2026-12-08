import { StyleSheet, Text, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, space } from '@/constants/theme';

export function AuthHeader({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.pig}>
        <Text style={{ fontSize: 56 }}>🐷</Text>
      </View>
      <AppText variant="title" style={{ textAlign: 'center' }}>
        Digital Bank
      </AppText>
      <AppText variant="muted" style={{ textAlign: 'center' }}>
        {subtitle}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, marginBottom: space.md },
  pig: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.sunshine,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
