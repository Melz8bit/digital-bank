import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CHILD_AVATARS,
  CHILD_COLORS,
  formatCents,
  parseDollarsToCents,
  type Child,
} from '@digital-bank/shared';
import { AppText, Button, Card, ErrorText, Field, Loading, Screen } from '@/components/ui';
import { PinGate } from '@/components/PinGate';
import {
  useArchiveChildMutation,
  useChildrenQuery,
  useCreateChildMutation,
  useUpdateChildMutation,
} from '@/hooks/useChildren';
import { useFamilyQuery } from '@/hooks/useFamily';
import { confirm } from '@/lib/confirm';
import { avatarEmoji, colors, fonts, radius, space } from '@/constants/theme';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/settings');
}

export default function ChildEditScreen() {
  return (
    <PinGate onCancel={close}>
      <ChildEditLoader />
    </PinGate>
  );
}

function ChildEditLoader() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const children = useChildrenQuery();
  if (!id) return <ChildForm />;
  if (children.isLoading) return <Loading />;
  const child = children.data?.children.find((c) => c.id === id);
  if (!child) {
    return (
      <Screen centered>
        <AppText variant="heading">That kid wasn't found.</AppText>
        <Button title="Back" variant="secondary" onPress={close} />
      </Screen>
    );
  }
  return <ChildForm child={child} />;
}

function ChildForm({ child }: { child?: Child }) {
  const family = useFamilyQuery();
  const children = useChildrenQuery();
  const create = useCreateChildMutation();
  const update = useUpdateChildMutation();
  const archive = useArchiveChildMutation();

  // A new kid starts with the next unused color and animal, like the API's own default.
  const count = children.data?.children.length ?? 0;
  const [name, setName] = useState(child?.name ?? '');
  const [avatar, setAvatar] = useState<string>(
    child ? avatarEmoji(child.avatar) : CHILD_AVATARS[count % CHILD_AVATARS.length]
  );
  const [colorHex, setColorHex] = useState<string>(
    child?.colorHex ?? CHILD_COLORS[count % CHILD_COLORS.length]
  );
  const [capText, setCapText] = useState(
    child?.capCents != null ? (child.capCents / 100).toFixed(2) : ''
  );
  const [formError, setFormError] = useState<string | null>(null);

  const familyCap = family.data?.family.defaultCapCents ?? null;
  const pending = create.isPending || update.isPending || archive.isPending;
  const serverError = create.error ?? update.error ?? archive.error;

  const save = () => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('Give your kid a name.');
      return;
    }
    let capCents: number | null = null;
    if (capText.trim()) {
      capCents = parseDollarsToCents(capText);
      if (capCents === null) {
        setFormError('Type the spending limit like 10 or 7.50, or leave it empty.');
        return;
      }
    }
    const input = { name: name.trim(), avatar, colorHex, capCents };
    if (child) {
      update.mutate({ childId: child.id, input }, { onSuccess: close });
    } else {
      create.mutate(input, { onSuccess: close });
    }
  };

  const remove = async () => {
    if (!child) return;
    const ok = await confirm(
      `Remove ${child.name}?`,
      `${child.name} and their money history will disappear from the app.`,
      'Remove'
    );
    if (ok) archive.mutate(child.id, { onSuccess: close });
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <AppText variant="title">{child ? `Edit ${child.name}` : 'Add a kid'}</AppText>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={styles.closeX}>✕</Text>
        </Pressable>
      </View>

      <View style={[styles.preview, { backgroundColor: colorHex }]}>
        <View style={styles.previewBubble}>
          <Text style={{ fontSize: 40 }}>{avatar}</Text>
        </View>
        <Text style={styles.previewName}>{name.trim() || 'Your kid'}</Text>
      </View>

      <Card>
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Ava"
          autoCapitalize="words"
          maxLength={40}
        />
      </Card>

      <Card>
        <AppText variant="heading">Pick an animal</AppText>
        <View style={styles.grid}>
          {CHILD_AVATARS.map((emoji) => (
            <Pressable
              key={emoji}
              onPress={() => setAvatar(emoji)}
              accessibilityRole="button"
              accessibilityState={{ selected: avatar === emoji }}
              style={[styles.avatarOption, avatar === emoji && { borderColor: colorHex }]}
            >
              <Text style={{ fontSize: 28 }}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <AppText variant="heading">Pick a color</AppText>
        <View style={styles.grid}>
          {CHILD_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColorHex(c)}
              accessibilityRole="button"
              accessibilityLabel={`Color ${c}`}
              accessibilityState={{ selected: colorHex === c }}
              style={[styles.swatch, { backgroundColor: c }, colorHex === c && styles.swatchOn]}
            >
              {colorHex === c ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <Field
          label="Spending limit (each time)"
          value={capText}
          onChangeText={setCapText}
          placeholder={familyCap !== null ? formatCents(familyCap) : 'No limit'}
          keyboardType="decimal-pad"
          inputMode="decimal"
          hint={
            familyCap !== null
              ? `Leave empty to use the family limit of ${formatCents(familyCap)}.`
              : 'The most they can spend in one go. Leave empty for no limit.'
          }
        />
      </Card>

      <ErrorText error={formError ?? serverError} />

      <Button
        title={child ? 'Save changes' : `Add ${name.trim() || 'kid'}`}
        onPress={save}
        loading={create.isPending || update.isPending}
        disabled={pending}
      />
      {child ? (
        <Button
          title={`Remove ${child.name}`}
          variant="danger"
          onPress={remove}
          loading={archive.isPending}
          disabled={pending}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeX: { fontFamily: fonts.heavy, fontSize: 24, color: colors.inkSoft, padding: space.sm },
  preview: {
    alignSelf: 'center',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    paddingHorizontal: space.xxl,
    borderRadius: radius.lg,
  },
  previewBubble: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: { fontFamily: fonts.black, fontSize: 22, color: colors.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  avatarOption: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchOn: { borderWidth: 4, borderColor: colors.ink },
  check: { color: colors.white, fontFamily: fonts.black, fontSize: 20 },
});
