import { useState } from 'react';
import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { LoginInputSchema } from '@digital-bank/shared';
import { useLoginMutation } from '@/hooks/useAuthMutations';
import { Button, Card, ErrorText, Field, Screen } from '@/components/ui';
import { AuthHeader } from '@/components/AuthHeader';
import { colors, fonts } from '@/constants/theme';

export default function LoginScreen() {
  const { mutate, isPending, error, reset } = useLoginMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = () => {
    reset();
    const parsed = LoginInputSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0].message);
      return;
    }
    setFormError(null);
    mutate(parsed.data);
  };

  return (
    <Screen scroll centered>
      <AuthHeader subtitle="Welcome back! Log in to see everyone's savings." />
      <Card>
        <Field
          label="Email"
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
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />
        <ErrorText error={formError ?? error} />
        <Button title="Log in" onPress={handleSubmit} loading={isPending} />
      </Card>
      <Link href="/signup" style={styles.link}>
        New here? <Text style={styles.linkStrong}>Make an account</Text>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { textAlign: 'center', fontFamily: fonts.bold, fontSize: 15, color: colors.inkSoft },
  linkStrong: { color: colors.primary, fontFamily: fonts.heavy },
});
