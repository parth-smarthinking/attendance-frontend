import * as Notifications from 'expo-notifications';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MessageSquareText } from 'lucide-react-native';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AuthLayout } from '@/components/app/AuthLayout';
import { Button, ErrorText, Txt } from '@/components/ui';
import { colors, fonts, radius } from '@/constants/theme';
import { getMe, sendOtp, verifyOtp } from '@/lib/api/endpoints';
import { ApiError, errorMessage, toApiError } from '@/lib/api/errors';
import { keys } from '@/lib/api/queries';
import { queryClient } from '@/lib/api/query-client';
import { nextRoute } from '@/lib/auth/next-route';
import { signInCodeOf, signInPushToken } from '@/lib/notifications/push';
import { useAuthStore } from '@/stores/auth-store';

const RESEND_S = 60;

/** M3: 6-box OTP, 60 s resend timer, wrong-attempt message. Verifying also registers this phone (DEV-01). */
export default function OtpScreen() {
  const { phone = '', resend } = useLocalSearchParams<{ phone: string; resend?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(Number(resend) || RESEND_S);
  const [locked, setLocked] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const masked = `+91 ${phone.slice(0, 2)}••• ••${phone.slice(-3)}`;

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  // When the code is pushed to this phone, fill it in and sign in, as if it was typed.
  const latestVerify = useRef<(value: string) => Promise<void>>(async () => undefined);
  useEffect(() => {
    latestVerify.current = verify;
  });
  useEffect(() => {
    const use = (n: Notifications.Notification) => {
      const otp = signInCodeOf(n);
      if (!otp) return;
      setCode(otp);
      void latestVerify.current(otp);
    };
    const received = Notifications.addNotificationReceivedListener(use);
    const tapped = Notifications.addNotificationResponseReceivedListener((r) => use(r.notification));
    return () => {
      received.remove();
      tapped.remove();
    };
  }, []);

  async function verify(value = code) {
    if (busy || locked) return;
    if (value.length !== 6) return setError('Enter the 6-digit code.');
    setBusy(true);
    setError(null);
    try {
      const res = await verifyOtp(phone, value);
      const auth = useAuthStore.getState();
      await auth.setTokens(res.access_token, res.refresh_token);
      auth.setSession(res.user, res.device_status);
      const me = await getMe();
      auth.setMe(me);
      queryClient.setQueryData(keys.me, me);
      router.replace(await nextRoute(me));
    } catch (e) {
      const err = toApiError(e);
      const attemptsLeft = err instanceof ApiError ? Number(err.details?.attempts_left ?? NaN) : NaN;
      if (err.code === 'OTP_LOCKED') {
        setLocked(true);
        setError('Too many wrong codes. This number is locked for 15 minutes.');
      } else if (err.code === 'OTP_INVALID') {
        setError(
          Number.isFinite(attemptsLeft) ? `Wrong code. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left.` : 'Wrong code. Check the notification and try again.',
        );
      } else if (err.code === 'OTP_EXPIRED') {
        setError('This code has expired. Request a new one.');
      } else if (err.code === 'FACE_MISMATCH' || err.code === 'FACE_NOT_VERIFIED') {
        // The face step has to be done again before a new code can be used.
        setLocked(true);
        setError(`${err.message}. Tap "Change number" to take the face photos again.`);
      } else setError(errorMessage(err));
      setCode('');
      setBusy(false);
    }
  }

  async function resendCode() {
    try {
      const res = await sendOtp(phone, await signInPushToken());
      setLeft(res.resend_after);
      setLocked(false);
      setError(null);
      setCode('');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <AuthLayout logo={false} footer={<Button title="Verify and sign in" size="lg" onPress={() => void verify()} loading={busy} disabled={locked} />}>
      <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8}>
        <ArrowLeft size={17} color={colors.muted} />
        <Txt size={13.5} weight="medium" color={colors.muted}>
          Change number
        </Txt>
      </Pressable>
      <View style={styles.icon}>
        <MessageSquareText size={24} color={colors.primary} />
      </View>
      <Txt size={28} weight="semibold" style={{ marginTop: 20, letterSpacing: -0.5, lineHeight: 36 }}>
        Enter the code
      </Txt>
      <Txt size={14} color={colors.muted} style={{ marginTop: 6 }}>
        If <Txt size={14} weight="medium">{masked}</Txt> is registered, a 6-digit code was sent as a notification to your registered phone, or to this phone if it is your first sign-in. It expires in 5 minutes. Lost your old phone? Ask your admin.
      </Txt>

      <Pressable onPress={() => input.current?.focus()} style={styles.boxes} accessibilityLabel="One-time code">
        {Array.from({ length: 6 }, (_, i) => {
          const active = i === Math.min(code.length, 5);
          return (
            <View key={i} style={[styles.box, active && styles.boxActive, !!error && { borderColor: colors.danger }]}>
              <Txt size={22} weight="semibold">
                {code[i] ?? ''}
              </Txt>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={code}
          onChangeText={(t) => {
            const v = t.replace(/\D/g, '').slice(0, 6);
            setCode(v);
            setError(null);
            if (v.length === 6) void verify(v);
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus
          maxLength={6}
          caretHidden
          style={styles.hidden}
        />
      </Pressable>
      <ErrorText>{error}</ErrorText>

      <View style={{ flexDirection: 'row', marginTop: 20, gap: 4 }}>
        <Txt size={13} color={colors.muted}>
          Didn&apos;t get it?
        </Txt>
        {left > 0 ? (
          <Txt size={13} color={colors.subtle}>
            Resend in {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </Txt>
        ) : (
          <Pressable onPress={() => void resendCode()}>
            <Txt size={13} weight="semibold" color={colors.primary}>
              Resend code
            </Txt>
          </Pressable>
        )}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 28 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  boxes: { flexDirection: 'row', gap: 8, marginTop: 32 },
  box: { flex: 1, maxWidth: 52, aspectRatio: 0.86, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  boxActive: { borderColor: colors.primary },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, fontFamily: fonts.regular },
});
