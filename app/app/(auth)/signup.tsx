import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SignupInputSchema } from '@digital-bank/shared';
import { useSignupMutation } from '@/hooks/useAuthMutations';
import { AppText, Button, Card, ErrorText, Field, Screen } from '@/components/ui';
import { AuthHeader } from '@/components/AuthHeader';
import { colors, fonts, radius, space } from '@/constants/theme';

type Mode = 'family' | 'invite';

export default function SignupScreen() {
  const { mutate, isPending, error, reset } = useSignupMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<Mode>('family');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = () => {
    reset();
    const parsed = SignupInputSchema.safeParse({
      email: email.trim(),
      password,
      ...(mode === 'family'
        ? { familyName: familyName.trim() }
        : { inviteCode: inviteCode.trim() }),
    });
    if (!parsed.success) {
      const message = parsed.error.issues[0].message;
      setFormError(
        message.startsWith('Either')
          ? mode === 'family'
            ? 'Give your family a name.'
            : 'Type the invite code you were given.'
          : message
      );
      return;
    }
    setFormError(null);
    mutate(parsed.data);
  };

  return (
    <Screen scroll centered>
      <AuthHeader subtitle="A pretend bank for real savings. Grown-ups sign up here." />

      <View style={styles.toggle}>
        {(
          [
            ['family', '🏡 New family'],
            ['invite', '✉️ I have a code'],
          ] as const
        ).map(([m, label]) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            style={[styles.toggleHalf, mode === m && styles.toggleOn]}
          >
            <Text style={[styles.toggleText, mode === m && { color: colors.white }]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Card>
        {mode === 'family' ? (
          <Field
            label="Family name"
            value={familyName}
            onChangeText={setFamilyName}
            placeholder="The Smiths"
            autoCapitalize="words"
            maxLength={60}
          />
        ) : (
          <Field
            label="Invite code"
            value={inviteCode}
            onChangeText={setInviteCode}
            placeholder="ABCD-2345"
            autoCapitalize="characters"
            autoCorrect={false}
            hint="Ask the grown-up who set up the bank to make one in Settings."
          />
        )}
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
          title={mode === 'family' ? 'Open our bank' : 'Join the family'}
          onPress={handleSubmit}
          loading={isPending}
        />
      </Card>

      <Link href="/login" style={styles.link}>
        Already have an account? <Text style={styles.linkStrong}>Log in</Text>
      </Link>
      <AppText variant="small" style={{ textAlign: 'center' }}>
        No real money is stored here. It's a notebook for what your kids have saved.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 2,
    borderColor: colors.line,
  },
  toggleHalf: { flex: 1, paddingVertical: 12, borderRadius: radius.pill, alignItems: 'center' },
  toggleOn: { backgroundColor: colors.primary },
  toggleText: { fontFamily: fonts.heavy, fontSize: 15, color: colors.ink },
  link: { textAlign: 'center', fontFamily: fonts.bold, fontSize: 15, color: colors.inkSoft },
  linkStrong: { color: colors.primary, fontFamily: fonts.heavy },
});
