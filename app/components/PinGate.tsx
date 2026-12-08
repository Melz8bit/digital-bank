import { ReactNode, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';
import { AppText, Button, ErrorText, Loading, Screen } from '@/components/ui';
import { PinPad } from '@/components/PinPad';
import {
  usePinStatusQuery,
  useSetPinMutation,
  useVerifyPinMutation,
} from '@/hooks/usePinMutations';
import { usePinStore } from '@/store/pinStore';
import { space } from '@/constants/theme';

/**
 * Shows `children` only in parent mode. Otherwise asks for the family PIN,
 * or walks through choosing one (type it twice) if the family has none yet.
 * Parent mode is shared app-wide and ends when the app goes to the background.
 */
export function PinGate({
  children,
  reason = 'Grown-ups only! Enter the family PIN.',
  onCancel,
}: {
  children: ReactNode;
  reason?: string;
  onCancel?: () => void;
}) {
  const unlocked = usePinStore((s) => s.unlocked);
  const status = usePinStatusQuery();

  if (unlocked) return <>{children}</>;
  if (status.isLoading) return <Loading />;
  if (status.error) {
    return (
      <Screen centered>
        <ErrorText error={status.error} />
        <Button title="Try again" onPress={() => status.refetch()} variant="secondary" />
      </Screen>
    );
  }

  return status.data?.pinSet ? (
    <EnterPin reason={reason} onCancel={onCancel} />
  ) : (
    <ChoosePin onCancel={onCancel} />
  );
}

function EnterPin({ reason, onCancel }: { reason: string; onCancel?: () => void }) {
  const unlock = usePinStore((s) => s.unlock);
  const verify = useVerifyPinMutation();
  const [pin, setPin] = useState('');

  const submit = (value: string) =>
    verify.mutate(
      { pin: value },
      {
        onSuccess: unlock,
        onError: () => setPin(''),
      }
    );

  return (
    <GateLayout
      emoji="🔒"
      title="Parent mode"
      subtitle={reason}
      onCancel={onCancel}
      error={verify.error}
    >
      <PinPad
        value={pin}
        onChange={(v) => {
          setPin(v);
          if (verify.error) verify.reset();
        }}
        onComplete={submit}
        disabled={verify.isPending}
      />
    </GateLayout>
  );
}

function ChoosePin({ onCancel }: { onCancel?: () => void }) {
  const queryClient = useQueryClient();
  const unlock = usePinStore((s) => s.unlock);
  const setPinMutation = useSetPinMutation();
  const [first, setFirst] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [mismatch, setMismatch] = useState(false);

  const complete = (value: string) => {
    if (first === null) {
      setFirst(value);
      setPin('');
      setMismatch(false);
      return;
    }
    if (value !== first) {
      setFirst(null);
      setPin('');
      setMismatch(true);
      return;
    }
    setPinMutation.mutate(
      { pin: value },
      {
        onSuccess: async () => {
          await queryClient.invalidateQueries({ queryKey: ['pinStatus'] });
          unlock();
        },
        onError: () => {
          setFirst(null);
          setPin('');
        },
      }
    );
  };

  return (
    <GateLayout
      emoji="✨"
      title={first === null ? 'Choose a family PIN' : 'Type it again'}
      subtitle={
        first === null
          ? 'Grown-ups use this 4-digit PIN to add money, spend and change settings. Keep it secret from the kids!'
          : 'Just to be sure you remember it.'
      }
      onCancel={onCancel}
      error={mismatch ? "Those PINs didn't match. Let's start again." : setPinMutation.error}
    >
      <PinPad
        value={pin}
        onChange={setPin}
        onComplete={complete}
        disabled={setPinMutation.isPending}
      />
    </GateLayout>
  );
}

function GateLayout({
  emoji,
  title,
  subtitle,
  children,
  onCancel,
  error,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  onCancel?: () => void;
  error?: { message: string } | string | null;
}) {
  return (
    <Screen scroll centered>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <AppText style={{ fontSize: 48 }}>{emoji}</AppText>
        <AppText variant="title" style={{ textAlign: 'center' }}>
          {title}
        </AppText>
        <AppText variant="muted" style={{ textAlign: 'center', maxWidth: 340 }}>
          {subtitle}
        </AppText>
      </View>
      <ErrorText error={error} />
      {children}
      {onCancel ? <Button title="Never mind" variant="ghost" onPress={onCancel} /> : null}
    </Screen>
  );
}
