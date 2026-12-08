import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  DEPOSIT_CATEGORIES,
  formatCents,
  parseDollarsToCents,
  TransactionInputSchema,
  type DepositCategory,
} from '@digital-bank/shared';
import {
  AppText,
  Button,
  Card,
  Chip,
  ErrorText,
  Field,
  Loading,
  noWebOutline,
  Screen,
} from '@/components/ui';
import { PinGate } from '@/components/PinGate';
import { useChildrenQuery } from '@/hooks/useChildren';
import { useCreateTransactionMutation, useFamilyTransactionsQuery } from '@/hooks/useTransactions';
import { useFamilyQuery } from '@/hooks/useFamily';
import { avatarEmoji, capitalize, colors, fonts, radius, space } from '@/constants/theme';

type TxType = 'deposit' | 'withdrawal';

const CATEGORY_EMOJI: Record<DepositCategory, string> = {
  allowance: '💵',
  gift: '🎁',
  chore: '🧹',
  other: '✨',
};

const QUICK_AMOUNTS = [100, 500, 1000, 2000];

function close() {
  // Opened straight from a URL there is nothing to go back to.
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function TransactionScreen() {
  return (
    <PinGate reason="Grown-ups add and spend money. Enter the family PIN." onCancel={close}>
      <TransactionForm />
    </PinGate>
  );
}

function TransactionForm() {
  const params = useLocalSearchParams<{ childId?: string; type?: string }>();
  const children = useChildrenQuery();
  const money = useFamilyTransactionsQuery();
  const family = useFamilyQuery();
  const mutation = useCreateTransactionMutation();

  const [type, setType] = useState<TxType>(params.type === 'withdrawal' ? 'withdrawal' : 'deposit');
  const [childId, setChildId] = useState<string | undefined>(params.childId || undefined);
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<DepositCategory>('allowance');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // An old error is confusing once the person has started fixing it.
  useEffect(() => {
    setFormError(null);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, childId, amountText, category, comment]);

  if (children.isLoading) return <Loading />;

  const kids = children.data?.children ?? [];
  // With only one kid there is nothing to choose.
  const child = kids.find((k) => k.id === childId) ?? (kids.length === 1 ? kids[0] : undefined);
  const balance = child ? (money.data?.balances[child.id] ?? 0) : 0;
  const cap = child ? (child.capCents ?? family.data?.family.defaultCapCents ?? null) : null;
  const amountCents = parseDollarsToCents(amountText);
  const isDeposit = type === 'deposit';

  const submit = () => {
    setFormError(null);
    mutation.reset();
    if (!child) {
      setFormError('Pick whose bank this is for.');
      return;
    }
    if (amountCents === null) {
      setFormError('Type an amount like 5 or 2.50.');
      return;
    }
    const parsed = TransactionInputSchema.safeParse(
      isDeposit ? { type, amountCents, category } : { type, amountCents, comment }
    );
    if (!parsed.success) {
      setFormError(parsed.error.issues[0].message);
      return;
    }
    mutation.mutate({ childId: child.id, input: parsed.data }, { onSuccess: close });
  };

  const actionLabel = (() => {
    const amount = amountCents ? formatCents(amountCents) : 'money';
    if (!child) return isDeposit ? `Add ${amount}` : `Spend ${amount}`;
    return isDeposit ? `Add ${amount} to ${child.name}'s bank` : `Spend ${amount}`;
  })();

  return (
    <Screen scroll>
      <View style={styles.header}>
        <AppText variant="title">{isDeposit ? 'Add money 💰' : 'Spend money 🛍️'}</AppText>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={styles.closeX}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.toggle}>
        {(['deposit', 'withdrawal'] as const).map((t) => {
          const selected = type === t;
          const tint = t === 'deposit' ? colors.deposit : colors.spend;
          return (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.toggleHalf, selected && { backgroundColor: tint }]}
            >
              <Text style={[styles.toggleText, selected && { color: colors.white }]}>
                {t === 'deposit' ? 'Add money' : 'Spend'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <AppText variant="heading">Whose bank?</AppText>
        {kids.length === 0 ? (
          <AppText variant="muted">Add a kid in Settings first.</AppText>
        ) : (
          <View style={styles.wrapRow}>
            {kids.map((k) => (
              <Chip
                key={k.id}
                label={`${avatarEmoji(k.avatar)} ${k.name}`}
                selected={k.id === child?.id}
                color={k.colorHex}
                onPress={() => setChildId(k.id)}
              />
            ))}
          </View>
        )}
        {child ? (
          <AppText variant="muted">
            {child.name} has <Text style={styles.strong}>{formatCents(balance)}</Text>
            {!isDeposit && cap !== null ? ` · can spend up to ${formatCents(cap)} at once` : ''}
          </AppText>
        ) : null}
      </Card>

      <Card>
        <AppText variant="heading">How much?</AppText>
        <View style={styles.amountRow}>
          <Text style={styles.dollar}>$</Text>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            placeholder="0.00"
            placeholderTextColor="#C9C1D6"
            keyboardType="decimal-pad"
            inputMode="decimal"
            style={[styles.amountInput, noWebOutline]}
            accessibilityLabel="Amount in dollars"
          />
        </View>
        <View style={styles.wrapRow}>
          {QUICK_AMOUNTS.map((cents) => (
            <Chip
              key={cents}
              label={formatCents(cents).replace('.00', '')}
              selected={amountCents === cents}
              color={isDeposit ? colors.deposit : colors.spend}
              onPress={() => setAmountText((cents / 100).toFixed(2))}
            />
          ))}
        </View>
      </Card>

      <Card>
        {isDeposit ? (
          <>
            <AppText variant="heading">Where is it from?</AppText>
            <View style={styles.wrapRow}>
              {DEPOSIT_CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  label={`${CATEGORY_EMOJI[c]} ${capitalize(c)}`}
                  selected={category === c}
                  color={colors.deposit}
                  onPress={() => setCategory(c)}
                />
              ))}
            </View>
          </>
        ) : (
          <Field
            label="What is it for?"
            value={comment}
            onChangeText={setComment}
            placeholder="A comic book, ice cream..."
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      </Card>

      <ErrorText error={formError ?? mutation.error} />

      <Button
        title={actionLabel}
        variant={isDeposit ? 'deposit' : 'spend'}
        onPress={submit}
        loading={mutation.isPending}
        disabled={kids.length === 0}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeX: { fontFamily: fonts.heavy, fontSize: 24, color: colors.inkSoft, padding: space.sm },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 2,
    borderColor: colors.line,
  },
  toggleHalf: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  toggleText: { fontFamily: fonts.heavy, fontSize: 16, color: colors.ink },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  strong: { fontFamily: fonts.heavy, color: colors.ink },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
  },
  dollar: { fontFamily: fonts.black, fontSize: 36, color: colors.inkSoft },
  amountInput: {
    flex: 1,
    fontFamily: fonts.black,
    fontSize: 36,
    color: colors.ink,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    minWidth: 0,
  },
});
