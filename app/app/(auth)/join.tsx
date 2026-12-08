import { useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SignupInputSchema, type InviteLookup } from '@digital-bank/shared';
import { useSignupMutation } from '@/hooks/useAuthMutations';
import { useInviteLookupQuery } from '@/hooks/useInvites';
import { AppText, Button, Card, ErrorText, Field, Screen } from '@/components/ui';
import { AuthHeader } from '@/components/AuthHeader';
import { colors, fonts, space } from '@/constants/theme';

/**
 * Signup is invite-only. Arrives from a link (/join?code=ABCD2345) or asks for the code,
 * checks it, then shows the right form: start a new family, or join an existing one.
 */
export default function JoinScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = params.code?.trim() || undefined;
  const lookup = useInviteLookupQuery(code);

  if (!code) return <EnterCode />;

  if (lookup.isLoading) {
    return (
      <Screen centered>
        <ActivityIndicator color={colors.primary} size="large" />
        <AppText variant="muted">Checking your invite...</AppText>
      </Screen>
    );
  }

  if (lookup.error || !lookup.data) {
    return (
      <Screen scroll centered>
        <AuthHeader subtitle="Hmm, that invite didn't work." />
        <ErrorText error={lookup.error ?? 'That invite is not valid.'} />
        <Button
          title="Try a different code"
          variant="secondary"
          onPress={() => router.setParams({ code: '' })}
        />
        <BackToLogin />
      </Screen>
    );
  }

  return <JoinForm code={code} invite={lookup.data.invite} />;
}

function EnterCode() {
  const [code, setCode] = useState('');
  const go = () => {
    const cleaned = code.trim();
    if (cleaned) router.setParams({ code: cleaned });
  };

  return (
    <Screen scroll centered>
      <AuthHeader subtitle="This bank is invite-only. Type the code from your invite." />
      <Card>
        <Field
          label="Invite code"
          value={code}
          onChangeText={setCode}
          placeholder="ABCD-2345"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={go}
        />
        <Button title="Continue" onPress={go} disabled={!code.trim()} />
      </Card>
      <BackToLogin />
    </Screen>
  );
}

function JoinForm({ code, invite }: { code: string; invite: InviteLookup }) {
  const { mutate, isPending, error, reset } = useSignupMutation();
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const newFamily = invite.kind === 'family';

  const handleSubmit = () => {
    reset();
    if (newFamily && !familyName.trim()) {
      setFormError('Give your family a name.');
      return;
    }
    const parsed = SignupInputSchema.safeParse({
      email: email.trim(),
      password,
      inviteCode: code,
      ...(newFamily ? { familyName: familyName.trim() } : {}),
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0].message);
      return;
    }
    setFormError(null);
    mutate(parsed.data);
  };

  return (
    <Screen scroll centered>
      <AuthHeader
        subtitle={
          newFamily
            ? "You're invited to start your own family bank!"
            : `You're invited to help run ${invite.familyName}'s bank.`
        }
      />
      <Card>
        {newFamily ? (
          <Field
            label="Family name"
            value={familyName}
            onChangeText={setFamilyName}
            placeholder="The Smiths"
            autoCapitalize="words"
            maxLength={60}
            hint={`The home screen will say "${familyName.trim() || 'The Smiths'} Bank".`}
          />
        ) : null}
        <Field
          label="Your email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
        />
        <Field
          label="Choose a password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="newPassword"
          autoComplete="new-password"
          hint="At least 8 characters."
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />
        <ErrorText error={formError ?? error} />
        <Button
          title={newFamily ? 'Open our bank' : `Join ${invite.familyName}`}
          onPress={handleSubmit}
          loading={isPending}
        />
      </Card>
      <BackToLogin />
      <AppText variant="small" style={{ textAlign: 'center' }}>
        No real money is stored here. It's a notebook for what your kids have saved.
      </AppText>
    </Screen>
  );
}

function BackToLogin() {
  return (
    <View style={{ alignItems: 'center', marginTop: space.sm }}>
      <Link href="/login" style={styles.link}>
        Already have an account? <Text style={styles.linkStrong}>Log in</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  link: { textAlign: 'center', fontFamily: fonts.bold, fontSize: 15, color: colors.inkSoft },
  linkStrong: { color: colors.primary, fontFamily: fonts.heavy },
});
