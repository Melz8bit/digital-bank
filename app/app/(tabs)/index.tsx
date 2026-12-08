import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { formatCents, type Child, type Transaction } from '@digital-bank/shared';
import { AppText, Button, Card, Chip, ErrorText, Loading, Screen } from '@/components/ui';
import { WeeklyChart } from '@/components/WeeklyChart';
import { useChildrenQuery } from '@/hooks/useChildren';
import { useFamilyTransactionsQuery, useSummaryQuery } from '@/hooks/useTransactions';
import { useFamilyQuery } from '@/hooks/useFamily';
import { avatarEmoji, capitalize, colors, fonts, radius, shadow, space } from '@/constants/theme';

const PAGE_SIZES = [10, 25, 50];

export default function HomeScreen() {
  const queryClient = useQueryClient();
  const [selectedChildId, setSelectedChildId] = useState<string | undefined>(undefined);
  const [limit, setLimit] = useState(PAGE_SIZES[0]);
  const childrenQuery = useChildrenQuery();
  const txQuery = useFamilyTransactionsQuery(selectedChildId, limit);
  const summaryQuery = useSummaryQuery(selectedChildId);
  const familyQuery = useFamilyQuery();
  const [refreshing, setRefreshing] = useState(false);

  if (childrenQuery.isLoading) return <Loading label="Opening the bank..." />;

  if (childrenQuery.error) {
    return (
      <Screen centered>
        <ErrorText error={childrenQuery.error} />
        <Button title="Try again" variant="secondary" onPress={() => childrenQuery.refetch()} />
      </Screen>
    );
  }

  const kids = childrenQuery.data?.children ?? [];
  const familyName = familyQuery.data ? `${familyQuery.data.family.name} Bank` : 'Family Bank';

  if (kids.length === 0) {
    return (
      <Screen centered>
        <AppText style={{ fontSize: 64 }}>🐷</AppText>
        <AppText variant="title" style={{ textAlign: 'center' }}>
          Welcome to {familyName}!
        </AppText>
        <AppText variant="muted" style={{ textAlign: 'center' }}>
          Add your first kid to start saving.
        </AppText>
        <Button title="Add a kid" icon="add-circle" onPress={() => router.push('/child-edit')} />
      </Screen>
    );
  }

  const childById = new Map(kids.map((child) => [child.id, child]));
  const selected = selectedChildId ? childById.get(selectedChildId) : undefined;
  const transactions = txQuery.data?.transactions ?? [];
  const canShowMore = transactions.length === limit && limit < PAGE_SIZES[PAGE_SIZES.length - 1];

  const openForm = (type: 'deposit' | 'withdrawal') =>
    router.push({ pathname: '/transaction', params: { type, childId: selectedChildId ?? '' } });

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['children'] }),
      queryClient.invalidateQueries({ queryKey: ['familyTransactions'] }),
      queryClient.invalidateQueries({ queryKey: ['summary'] }),
      queryClient.invalidateQueries({ queryKey: ['family'] }),
    ]);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <View style={styles.inner}>
          <View>
            <AppText variant="title">{familyName}</AppText>
            <AppText variant="muted">
              {selected
                ? `Looking at ${selected.name}'s money`
                : kids.length > 1
                  ? "Everyone's money. Tap a kid to see just theirs."
                  : "Everyone's money in one place"}
            </AppText>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardRow}
            style={styles.cardScroller}
          >
            {kids.map((child) => (
              <BalanceCard
                key={child.id}
                child={child}
                balance={txQuery.data?.balances[child.id]}
                dimmed={!!selectedChildId && selectedChildId !== child.id}
                selected={selectedChildId === child.id}
                onPress={() =>
                  setSelectedChildId((current) => (current === child.id ? undefined : child.id))
                }
              />
            ))}
          </ScrollView>

          {selected ? (
            <View style={styles.filterRow}>
              <Chip
                label="← Show everyone"
                selected={false}
                onPress={() => setSelectedChildId(undefined)}
              />
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              title="Add money"
              icon="add-circle"
              variant="deposit"
              onPress={() => openForm('deposit')}
              style={{ flex: 1 }}
            />
            <Button
              title="Spend"
              icon="remove-circle"
              variant="spend"
              onPress={() => openForm('withdrawal')}
              style={{ flex: 1 }}
            />
          </View>

          {summaryQuery.data ? <WeeklyChart weeks={summaryQuery.data.weeks} /> : null}

          <Card>
            <AppText variant="heading">Recent activity</AppText>
            {txQuery.error ? <ErrorText error={txQuery.error} /> : null}
            {transactions.length === 0 && !txQuery.isLoading ? (
              <AppText variant="muted" style={{ paddingVertical: space.md }}>
                No money moves yet. Tap "Add money" to start!
              </AppText>
            ) : (
              transactions.map((tx, i) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  child={childById.get(tx.childId)}
                  showName={!selectedChildId}
                  last={i === transactions.length - 1}
                />
              ))
            )}
            {canShowMore ? (
              <Button
                title="Show more"
                variant="secondary"
                loading={txQuery.isFetching}
                onPress={() =>
                  setLimit((current) => PAGE_SIZES.find((size) => size > current) ?? current)
                }
              />
            ) : null}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function BalanceCard({
  child,
  balance,
  dimmed,
  selected,
  onPress,
}: {
  child: Child;
  balance: number | undefined;
  dimmed: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${child.name}: ${balance === undefined ? 'loading' : formatCents(balance)}`}
      style={({ pressed }) => [
        styles.balanceCard,
        { backgroundColor: child.colorHex },
        dimmed && styles.cardDimmed,
        selected && styles.cardSelected,
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <View style={styles.avatarBubble}>
        <Text style={styles.avatar}>{avatarEmoji(child.avatar)}</Text>
      </View>
      <Text style={styles.cardName} numberOfLines={1}>
        {child.name}
      </Text>
      <Text style={styles.cardAmount} numberOfLines={1} adjustsFontSizeToFit>
        {balance === undefined ? '...' : formatCents(balance)}
      </Text>
    </Pressable>
  );
}

function TransactionRow({
  tx,
  child,
  showName,
  last,
}: {
  tx: Transaction;
  child: Child | undefined;
  showName: boolean;
  last: boolean;
}) {
  const isDeposit = tx.type === 'deposit';
  const what = tx.comment ?? (tx.category ? capitalize(tx.category) : '');
  const date = new Date(tx.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={[styles.txRow, !last && styles.txDivider]}>
      <View
        style={[
          styles.txIcon,
          { backgroundColor: isDeposit ? colors.depositSoft : colors.spendSoft },
        ]}
      >
        <Text style={{ fontSize: 18 }}>{child ? avatarEmoji(child.avatar) : '💰'}</Text>
      </View>
      <View style={styles.txMiddle}>
        <Text style={styles.txTitle} numberOfLines={1}>
          {showName && child ? `${child.name} · ` : ''}
          {what}
        </Text>
        <Text style={styles.txDetail}>{date}</Text>
      </View>
      <Text style={[styles.txAmount, { color: isDeposit ? colors.deposit : colors.spend }]}>
        {isDeposit ? '+' : '−'}
        {formatCents(tx.amountCents)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: space.xl, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.lg },
  cardScroller: { flexGrow: 0, marginHorizontal: -space.xl },
  cardRow: { gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.sm },
  balanceCard: {
    width: 156,
    padding: space.lg,
    borderRadius: radius.lg,
    gap: 2,
    borderWidth: 3,
    borderColor: 'transparent',
    ...shadow,
  },
  cardDimmed: { opacity: 0.45 },
  cardSelected: { borderColor: colors.ink },
  avatarBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  avatar: { fontSize: 26 },
  cardName: { fontFamily: fonts.heavy, color: colors.white, fontSize: 16, opacity: 0.95 },
  cardAmount: { fontFamily: fonts.black, color: colors.white, fontSize: 28 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.md },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  txDivider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMiddle: { flex: 1 },
  txTitle: { fontFamily: fonts.heavy, fontSize: 15, color: colors.ink },
  txDetail: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  txAmount: { fontFamily: fonts.black, fontSize: 16 },
});
