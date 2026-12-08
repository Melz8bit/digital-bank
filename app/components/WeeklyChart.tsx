import { StyleSheet, Text, View } from 'react-native';
import { formatCents, type SummaryWeek } from '@digital-bank/shared';
import { AppText, Card } from '@/components/ui';
import { colors, fonts, radius, space } from '@/constants/theme';

const CHART_HEIGHT = 120;

// weekStart is a calendar date (YYYY-MM-DD); read the parts directly so no time zone can shift it.
function weekLabel(weekStart: string) {
  const [, m, d] = weekStart.split('-').map(Number);
  return `${m}/${d}`;
}

function weekLongLabel(weekStart: string) {
  const [y, m, d] = weekStart.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Money in vs. money out, one pair of bars per week. Built from Views, no chart library. */
export function WeeklyChart({ weeks }: { weeks: SummaryWeek[] }) {
  const max = Math.max(1, ...weeks.flatMap((w) => [w.incomeCents, w.spendingCents]));
  const totalIn = weeks.reduce((sum, w) => sum + w.incomeCents, 0);
  const totalOut = weeks.reduce((sum, w) => sum + w.spendingCents, 0);
  const empty = totalIn === 0 && totalOut === 0;

  return (
    <Card>
      <View style={styles.headerRow}>
        <AppText variant="heading">Money in & out</AppText>
        <AppText variant="small">Last {weeks.length} weeks</AppText>
      </View>

      <View style={styles.legend}>
        <LegendItem color={colors.deposit} label="In" amount={totalIn} />
        <LegendItem color={colors.spend} label="Out" amount={totalOut} />
      </View>

      {empty ? (
        <AppText variant="muted" style={{ textAlign: 'center', paddingVertical: space.lg }}>
          Nothing yet. Add some money to see the bars grow! 🌱
        </AppText>
      ) : (
        <View style={styles.chart}>
          {weeks.map((w, i) => (
            <View
              key={w.weekStart}
              style={styles.week}
              accessible
              accessibilityLabel={`Week of ${weekLongLabel(w.weekStart)}: in ${formatCents(
                w.incomeCents
              )}, out ${formatCents(w.spendingCents)}`}
            >
              <View style={styles.bars}>
                <Bar value={w.incomeCents} max={max} color={colors.deposit} />
                <Bar value={w.spendingCents} max={max} color={colors.spend} />
              </View>
              <Text
                style={[styles.weekLabel, i === weeks.length - 1 && styles.thisWeek]}
                numberOfLines={1}
              >
                {i === weeks.length - 1 ? 'Now' : weekLabel(w.weekStart)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  // A sliver for tiny non-zero values so they don't vanish next to big ones.
  const height = value === 0 ? 0 : Math.max(4, (value / max) * CHART_HEIGHT);
  return <View style={[styles.bar, { height, backgroundColor: color }]} />;
}

function LegendItem({ color, label, amount }: { color: string; label: string; amount: number }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>
        {label} <Text style={{ color }}>{formatCents(amount)}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  legend: { flexDirection: 'row', gap: space.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontFamily: fonts.heavy, fontSize: 15, color: colors.ink },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: space.sm,
  },
  week: { flex: 1, alignItems: 'center', gap: 6 },
  bars: {
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  bar: { width: 10, borderRadius: radius.sm / 2 },
  weekLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.inkSoft },
  thisWeek: { color: colors.ink, fontFamily: fonts.heavy },
});
