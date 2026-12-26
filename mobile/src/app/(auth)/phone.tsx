import { router } from 'expo-router';
import { Phone } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AuthLayout } from '@/components/app/AuthLayout';
import { Button, ErrorText, Txt } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { useFormError } from '@/hooks/use-form-error';
import { sendOtp } from '@/lib/api/endpoints';
import { startSignInFace } from '@/lib/api/face';
import { signInPushToken } from '@/lib/notifications/push';
import { errorMessage } from '@/lib/api/errors';

/** M2: Login with mobile number (+91). The first sign-in on a phone asks for the face first, then the OTP. */
export default function PhoneScreen() {
  const [digits, setDigits] = useState('');
  const [error, setError] = useFormError([digits]);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);

  async function send() {
    if (busy) return;
    if (!/^[6-9]\d{9}$/.test(digits)) return setError('Enter your 10-digit mobile number.');
    setError(null);
    setBusy(true);
    try {
      const next = await startSignInFace(digits);
      if (next.step === 'FACE') {
        router.push({ pathname: '/verify-face', params: { phone: digits, challenge: next.challenge_id, steps: next.steps.join(',') } });
        return;
      }
      const res = await sendOtp(digits, await signInPushToken());
      router.push({ pathname: '/otp', params: { phone: digits, resend: String(res.resend_after) } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout footer={<Button title="Continue" size="lg" onPress={() => void send()} loading={busy} />}>
      <View style={{ marginTop: 56 }}>
        <Txt size={12} weight="semibold" color={colors.primary} style={{ letterSpacing: 1.4 }}>
          EMPLOYEE
        </Txt>
        <Txt size={30} weight="semibold" style={{ marginTop: 4, letterSpacing: -0.5, lineHeight: 38 }}>
          Sign in
        </Txt>
        <Txt size={14} color={colors.muted} style={{ marginTop: 6 }}>
          Enter your registered mobile number. We&apos;ll send a 6-digit code as a notification.
        </Txt>

        <Txt size={13.5} weight="medium" style={{ marginTop: 40 }}>
          Mobile number
        </Txt>
        <View style={[styles.field, focused && { borderBottomColor: colors.primary }]}>
          <Phone size={17} color={colors.subtle} />
          <Txt size={16} weight="medium">
            +91
          </Txt>
          <View style={styles.sep} />
          <TextInput
            value={digits}
            onChangeText={(t) => setDigits(t.replace(/\D/g, '').slice(0, 10))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={() => void send()}
            keyboardType="number-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder="98765 43210"
            placeholderTextColor={colors.subtle}
            autoFocus
            maxLength={10}
            style={styles.input}
            accessibilityLabel="Mobile number"
          />
        </View>
        <ErrorText>{error}</ErrorText>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1.5, borderBottomColor: colors.lineStrong, marginTop: 6 },
  sep: { width: 1, height: 20, backgroundColor: colors.lineStrong },
  input: { flex: 1, height: 50, fontFamily: fonts.regular, fontSize: 17, letterSpacing: 0.6, color: colors.ink },
});
