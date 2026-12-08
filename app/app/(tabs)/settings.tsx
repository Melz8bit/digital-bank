import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { formatCents, parseDollarsToCents, type Family } from '@digital-bank/shared';
import {
  AppText,
  Button,
  Card,
  ErrorText,
  Field,
  Loading,
  Screen,
  SuccessText,
} from '@/components/ui';
import { PinGate } from '@/components/PinGate';
import { useChildrenQuery } from '@/hooks/useChildren';
import {
  useChangePasswordMutation,
  useChangePinMutation,
  useCreateInviteMutation,
  useDeleteInviteMutation,
  useFamilyQuery,
  useInvitesQuery,
  useParentsQuery,
  useRemoveParentMutation,
  useUpdateFamilyMutation,
} from '@/hooks/useFamily';
import { useAuthStore } from '@/store/authStore';
import { usePinStore } from '@/store/pinStore';
import { logout } from '@/lib/logout';
import { confirm } from '@/lib/confirm';
import { avatarEmoji, colors, fonts, radius, space } from '@/constants/theme';

export default function SettingsScreen() {
  return (
    <PinGate reason="Settings are for grown-ups. Enter the family PIN.">
      <SettingsContent />
    </PinGate>
  );
}

function SettingsContent() {
  const lock = usePinStore((s) => s.lock);
  const email = useAuthStore((s) => s.parent?.email);

  return (
    <Screen scroll>
      <View style={styles.titleRow}>
        <AppText variant="title">Settings</AppText>
        <Button
          title="Lock"
          icon="lock-closed"
          variant="secondary"
          onPress={lock}
          style={styles.lockBtn}
        />
      </View>

      <KidsSection />
      <FamilySection />
      <GrownUpsSection />
      <PinSection />
      <PasswordSection />

      <Card>
        <AppText variant="heading">Account</AppText>
        {email ? <AppText variant="muted">Logged in as {email}</AppText> : null}
        <Button
          title="Log out"
          variant="danger"
          onPress={async () => {
            if (
              await confirm(
                'Log out?',
                'You will need your email and password to come back.',
                'Log out'
              )
            ) {
              logout();
            }
          }}
        />
      </Card>
    </Screen>
  );
}

function KidsSection() {
  const children = useChildrenQuery();
  const family = useFamilyQuery();
  const familyCap = family.data?.family.defaultCapCents ?? null;
  const kids = children.data?.children ?? [];

  return (
    <Card>
      <AppText variant="heading">Kids</AppText>
      <ErrorText error={children.error} />
      {kids.map((kid) => {
        const cap = kid.capCents ?? familyCap;
        return (
          <Pressable
            key={kid.id}
            onPress={() => router.push({ pathname: '/child-edit', params: { id: kid.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${kid.name}`}
            style={({ pressed }) => [styles.kidRow, pressed && { opacity: 0.7 }]}
          >
            <View style={[styles.kidAvatar, { backgroundColor: kid.colorHex }]}>
              <Text style={{ fontSize: 22 }}>{avatarEmoji(kid.avatar)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.kidName}>{kid.name}</Text>
              <AppText variant="small">
                {cap !== null ? `Can spend up to ${formatCents(cap)} at once` : 'No spending limit'}
              </AppText>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        );
      })}
      <Button
        title="Add a kid"
        icon="add-circle"
        variant="secondary"
        onPress={() => router.push('/child-edit')}
      />
    </Card>
  );
}

function FamilySection() {
  const family = useFamilyQuery();
  if (family.isLoading || !family.data) {
    return (
      <Card>
        <AppText variant="heading">Family</AppText>
        {family.error ? (
          <ErrorText error={family.error} />
        ) : (
          <AppText variant="muted">Loading...</AppText>
        )}
      </Card>
    );
  }
  // Keyed so the form resets to fresh values after a save.
  return <FamilyForm key={JSON.stringify(family.data.family)} family={family.data.family} />;
}

function FamilyForm({ family }: { family: Family }) {
  const update = useUpdateFamilyMutation();
  const [name, setName] = useState(family.name);
  const [capText, setCapText] = useState(
    family.defaultCapCents !== null ? (family.defaultCapCents / 100).toFixed(2) : ''
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setFormError(null);
    setSaved(false);
    let defaultCapCents: number | null = null;
    if (capText.trim()) {
      defaultCapCents = parseDollarsToCents(capText);
      if (defaultCapCents === null) {
        setFormError('Type the limit like 10 or 7.50, or leave it empty.');
        return;
      }
    }
    update.mutate({ name: name.trim(), defaultCapCents }, { onSuccess: () => setSaved(true) });
  };

  return (
    <Card>
      <AppText variant="heading">Family</AppText>
      <Field
        label="Family name"
        value={name}
        onChangeText={setName}
        placeholder="The Smiths"
        autoCapitalize="words"
        maxLength={60}
        hint={`The home screen says "${name.trim() || '...'} Bank".`}
      />
      <Field
        label="Spending limit for everyone (each time)"
        value={capText}
        onChangeText={setCapText}
        placeholder="No limit"
        keyboardType="decimal-pad"
        inputMode="decimal"
        hint="A kid's own limit wins over this one. Leave empty for no limit."
      />
      <ErrorText error={formError ?? update.error} />
      <SuccessText message={saved ? 'Saved!' : null} />
      <Button title="Save family" onPress={save} loading={update.isPending} />
    </Card>
  );
}

function GrownUpsSection() {
  const myId = useAuthStore((s) => s.parent?.id);
  const parents = useParentsQuery();
  const invites = useInvitesQuery();
  const createInvite = useCreateInviteMutation();
  const deleteInvite = useDeleteInviteMutation();
  const removeParent = useRemoveParentMutation();
  const [copied, setCopied] = useState<string | null>(null);

  const share = async (code: string) => {
    const message = `Join our family bank! Sign up, choose "I have a code" and type: ${code}`;
    if (Platform.OS === 'web') {
      await navigator.clipboard?.writeText(code);
      setCopied(code);
      return;
    }
    await Share.share({ message });
  };

  const remove = async (parentId: string, email: string) => {
    if (await confirm(`Remove ${email}?`, 'They will be logged out and lose access.', 'Remove')) {
      removeParent.mutate(parentId);
    }
  };

  return (
    <Card>
      <AppText variant="heading">Grown-ups</AppText>
      <AppText variant="muted">Everyone here can add money, spend and change settings.</AppText>
      <ErrorText error={parents.error ?? removeParent.error} />
      {(parents.data?.parents ?? []).map((p) => (
        <View key={p.id} style={styles.listRow}>
          <Text style={styles.rowEmoji}>🧑</Text>
          <Text style={styles.rowText} numberOfLines={1}>
            {p.email}
            {p.id === myId ? ' (you)' : ''}
          </Text>
          {p.id !== myId ? (
            <Pressable onPress={() => remove(p.id, p.email)} accessibilityRole="button">
              <Text style={styles.linkDanger}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      ))}

      <View style={styles.divider} />
      <AppText variant="label">Invite another grown-up</AppText>
      <AppText variant="small">
        Codes work once and last 7 days. The other grown-up picks "I have a code" when signing up.
      </AppText>
      {(invites.data?.invites ?? []).map((invite) => (
        <View key={invite.id} style={styles.inviteBox}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inviteCode} selectable>
              {invite.code.slice(0, 4)}-{invite.code.slice(4)}
            </Text>
            <AppText variant="small">
              Expires{' '}
              {new Date(invite.expiresAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
            </AppText>
          </View>
          <Pressable onPress={() => share(invite.code)} accessibilityRole="button">
            <Text style={styles.link}>
              {Platform.OS === 'web' ? (copied === invite.code ? 'Copied!' : 'Copy') : 'Share'}
            </Text>
          </Pressable>
          <Pressable onPress={() => deleteInvite.mutate(invite.id)} accessibilityRole="button">
            <Text style={styles.linkDanger}>Cancel</Text>
          </Pressable>
        </View>
      ))}
      <ErrorText error={createInvite.error ?? deleteInvite.error ?? invites.error} />
      <Button
        title="Make an invite code"
        icon="mail"
        variant="secondary"
        onPress={() => createInvite.mutate()}
        loading={createInvite.isPending}
      />
    </Card>
  );
}

function PinSection() {
  const change = useChangePinMutation();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [done, setDone] = useState(false);

  const save = () => {
    setDone(false);
    change.mutate(
      { currentPin, newPin },
      {
        onSuccess: () => {
          setDone(true);
          setCurrentPin('');
          setNewPin('');
        },
      }
    );
  };

  return (
    <Card>
      <AppText variant="heading">Family PIN</AppText>
      <View style={styles.twoCol}>
        <View style={{ flex: 1 }}>
          <Field
            label="Current PIN"
            value={currentPin}
            onChangeText={setCurrentPin}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={4}
            secureTextEntry
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="New PIN"
            value={newPin}
            onChangeText={setNewPin}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={4}
            secureTextEntry
          />
        </View>
      </View>
      <ErrorText error={change.error} />
      <SuccessText message={done ? 'PIN changed. Tell the other grown-ups!' : null} />
      <Button
        title="Change PIN"
        variant="secondary"
        onPress={save}
        loading={change.isPending}
        disabled={currentPin.length !== 4 || newPin.length !== 4}
      />
    </Card>
  );
}

function PasswordSection() {
  const change = useChangePasswordMutation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);

  const save = () => {
    setDone(false);
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setDone(true);
          setCurrentPassword('');
          setNewPassword('');
        },
      }
    );
  };

  return (
    <Card>
      <AppText variant="heading">Your password</AppText>
      <Field
        label="Current password"
        value={currentPassword}
        onChangeText={setCurrentPassword}
        secureTextEntry
        textContentType="password"
        autoComplete="current-password"
      />
      <Field
        label="New password"
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <ErrorText error={change.error} />
      <SuccessText message={done ? 'Password changed.' : null} />
      <Button
        title="Change password"
        variant="secondary"
        onPress={save}
        loading={change.isPending}
        disabled={!currentPassword || !newPassword}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lockBtn: { minHeight: 40, paddingHorizontal: space.lg },
  kidRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 },
  kidAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kidName: { fontFamily: fonts.heavy, fontSize: 16, color: colors.ink },
  chevron: { fontFamily: fonts.heavy, fontSize: 28, color: colors.inkSoft },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 4 },
  rowEmoji: { fontSize: 20 },
  rowText: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  link: { fontFamily: fonts.heavy, color: colors.primary, fontSize: 15, padding: 4 },
  linkDanger: { fontFamily: fonts.heavy, color: colors.danger, fontSize: 15, padding: 4 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: space.xs },
  inviteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: space.md,
  },
  inviteCode: { fontFamily: fonts.black, fontSize: 22, letterSpacing: 2, color: colors.primary },
  twoCol: { flexDirection: 'row', gap: space.md },
});
