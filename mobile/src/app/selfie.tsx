import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraOff, CircleCheck, RefreshCcw, ScanFace, ShieldAlert, UserRound, WifiOff, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Txt } from '@/components/ui';
import { punchDoneTitles, punchNouns, punchTitles } from '@/constants/labels';
import { MAX_CONTENT_WIDTH, colors, radius } from '@/constants/theme';
import { punch } from '@/lib/api/endpoints';
import { errorMessage, toApiError } from '@/lib/api/errors';
import { refreshAttendance } from '@/lib/api/queries';
import { prepareSelfie, sampleSelfie } from '@/lib/attendance/selfie';
import { isDevSimulator } from '@/lib/device/integrity';
import { fmtMinutes, fmtTime } from '@/lib/format';
import { getPunchFix } from '@/lib/location/presence';
import type { PunchResult, PunchType } from '@/types/api';

type Step =
  | { kind: 'camera' }
  | { kind: 'review'; uri: string | null }
  | { kind: 'sending'; uri: string | null }
  | { kind: 'done'; result: PunchResult }
  | { kind: 'blocked'; message: string; noInternet?: boolean };

/** M7: front camera, capture, retake, confirm; then the punch result (success or the blocked reason). */
export default function SelfieScreen() {
  const { type = 'CHECK_IN' } = useLocalSearchParams<{ type: PunchType }>();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  // isAvailableAsync exists only on web (it throws on iOS/Android). On a phone the
  // camera is assumed present and onMountError reports a real failure; dev
  // simulators use the sample photo instead.
  const [available, setAvailable] = useState<boolean | null>(Platform.OS === 'web' ? null : !isDevSimulator);
  const [step, setStep] = useState<Step>({ kind: 'camera' });
  const camera = useRef<CameraView>(null);
  /** Key of a punch whose answer never arrived. The retry sends it again, so a punch the server did save is not refused. */
  const unanswered = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    CameraView.isAvailableAsync()
      .then(setAvailable)
      .catch(() => setAvailable(false));
  }, []);

  async function capture() {
    if (!camera.current) return;
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.6, shutterSound: false });
      if (pic?.uri) setStep({ kind: 'review', uri: pic.uri });
    } catch {
      setStep({ kind: 'blocked', message: 'The camera could not take a photo. Try again.' });
    }
  }

  async function confirm(uri: string | null) {
    setStep({ kind: 'sending', uri });
    let fix;
    try {
      // Read the location now: the server refuses fixes older than 30 s.
      fix = await getPunchFix();
    } catch {
      return setStep({ kind: 'blocked', message: 'Could not read your location. Turn on Location and try again.' });
    }
    let selfie;
    try {
      selfie = uri ? await prepareSelfie(uri) : await sampleSelfie();
    } catch {
      return setStep({ kind: 'blocked', message: 'The photo could not be used. Take it again.' });
    }
    const retryKey = unanswered.current;
    if (retryKey) fix = { ...fix, idempotency_key: retryKey };
    try {
      const result = await punch(type, fix, selfie);
      unanswered.current = null;
      refreshAttendance();
      setStep({ kind: 'done', result });
    } catch (e) {
      const err = toApiError(e);
      refreshAttendance();
      // Attendance is only marked with the server's answer: nothing is saved on the phone to send later.
      if (err.code === 'NETWORK_ERROR') {
        unanswered.current = fix.idempotency_key;
        return setStep({ kind: 'blocked', noInternet: true, message: `Your ${punchNouns[type]} is not confirmed. Connect to the internet and try again.` });
      }
      unanswered.current = null;
      if (retryKey && err.code === 'CONFLICT') {
        return setStep({ kind: 'blocked', message: `Your ${punchNouns[type]} may already be marked. Check Home before trying again.` });
      }
      // Blocked punches (422) carry the reason the employee should see, for example the BRD 10.4 face messages.
      setStep({ kind: 'blocked', message: errorMessage(err) });
    }
  }

  const close = () => router.back();
  const showCamera = step.kind === 'camera';
  const needsPermission = showCamera && available && permission && !permission.granted;
  const noCamera = showCamera && available === false;

  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.top}>
        <Pressable onPress={close} accessibilityLabel="Close" hitSlop={10} style={styles.close}>
          <X size={22} color="#fff" />
        </Pressable>
        <Txt size={17} weight="semibold" color="#fff">
          {punchTitles[type]}
        </Txt>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.body}>
        {step.kind === 'done' ? (
          <Result
            tone="green"
            icon={<CircleCheck size={44} color={colors.success} />}
            title={punchDoneTitles[type]}
            text={[
              `${fmtTime(step.result.server_time)}${step.result.site ? ` at ${step.result.site.name}` : ''}.`,
              type === 'CHECK_IN' && step.result.late_minutes > 0 ? `Late by ${fmtMinutes(step.result.late_minutes)}.` : null,
              type === 'CHECK_OUT' && step.result.worked_minutes ? `Worked ${fmtMinutes(step.result.worked_minutes)}.` : null,
            ]
              .filter(Boolean)
              .join(' ')}
            action={<Button title="Back to home" size="lg" variant="success" onPress={close} style={{ alignSelf: 'stretch' }} />}
          />
        ) : step.kind === 'blocked' ? (
          <Result
            tone="red"
            icon={step.noInternet ? <WifiOff size={44} color={colors.danger} /> : <ShieldAlert size={44} color={colors.danger} />}
            title={step.noInternet ? 'No internet connection' : 'Punch blocked'}
            text={step.message}
            action={
              <View style={{ alignSelf: 'stretch', gap: 10 }}>
                <Button title="Retry" size="lg" icon={<RefreshCcw size={18} color="#fff" />} onPress={() => setStep({ kind: 'camera' })} />
                <Button title="Cancel" size="lg" variant="ghost" onPress={close} />
              </View>
            }
          />
        ) : (
          <>
            <View style={styles.frame}>
              {showCamera && available && permission?.granted ? (
                <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="front" mirror animateShutter onMountError={() => setAvailable(false)} />
              ) : step.kind !== 'camera' && step.uri ? (
                <Image source={{ uri: step.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <View style={styles.placeholder}>
                  {available === null ? (
                    <ActivityIndicator color="#fff" />
                  ) : needsPermission ? (
                    <CameraOff size={40} color="rgba(255,255,255,0.7)" />
                  ) : (
                    <UserRound size={84} color="rgba(255,255,255,0.35)" />
                  )}
                  {(noCamera || (!showCamera && !step.uri)) && (
                    <Txt size={12.5} color="rgba(255,255,255,0.7)" style={{ marginTop: 12, textAlign: 'center' }}>
                      {isDevSimulator ? 'No camera on the simulator.\nA sample photo is sent instead.' : 'The camera is not available.'}
                    </Txt>
                  )}
                </View>
              )}
              {showCamera && <View style={styles.oval} pointerEvents="none" />}
              {step.kind === 'sending' && (
                <View style={styles.sending}>
                  <ActivityIndicator size="large" color="#fff" />
                  <Txt size={14} weight="medium" color="#fff" style={{ marginTop: 12 }}>
                    Checking your face and location…
                  </Txt>
                </View>
              )}
            </View>

            {needsPermission ? (
              <View style={styles.actions}>
                <Txt size={13.5} color="rgba(255,255,255,0.8)" style={{ textAlign: 'center' }}>
                  Allow the camera to take your attendance selfie.
                </Txt>
                <Button
                  title={permission.canAskAgain ? 'Allow camera' : 'Open Settings'}
                  size="lg"
                  onPress={() => (permission.canAskAgain ? void requestPermission() : void Linking.openSettings())}
                  style={{ alignSelf: 'stretch' }}
                />
              </View>
            ) : noCamera ? (
              <View style={styles.actions}>
                {isDevSimulator ? (
                  <Button title="Use sample photo" size="lg" onPress={() => setStep({ kind: 'review', uri: null })} style={{ alignSelf: 'stretch' }} />
                ) : (
                  <Button title="Close" size="lg" variant="secondary" onPress={close} style={{ alignSelf: 'stretch' }} />
                )}
              </View>
            ) : step.kind === 'camera' ? (
              <View style={styles.actions}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ScanFace size={16} color="rgba(255,255,255,0.75)" />
                  <Txt size={13} color="rgba(255,255,255,0.75)">
                    Keep your face inside the oval, in good light
                  </Txt>
                </View>
                <Pressable onPress={() => void capture()} accessibilityRole="button" accessibilityLabel="Take selfie" style={({ pressed }) => [styles.shutter, pressed && { transform: [{ scale: 0.94 }] }]}>
                  <View style={styles.shutterInner} />
                </Pressable>
              </View>
            ) : (
              <View style={[styles.actions, { flexDirection: 'row', gap: 12 }]}>
                <Button title="Retake" size="lg" variant="secondary" style={{ flex: 1 }} disabled={step.kind === 'sending'} onPress={() => setStep({ kind: 'camera' })} />
                <Button title="Confirm" size="lg" style={{ flex: 1 }} loading={step.kind === 'sending'} onPress={() => void confirm(step.uri)} />
              </View>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function Result({ tone, icon, title, text, action }: { tone: 'green' | 'red'; icon: React.ReactNode; title: string; text: string; action: React.ReactNode }) {
  const bg = tone === 'green' ? colors.successSoft : colors.dangerSoft;
  return (
    <View style={styles.result}>
      <View style={[styles.resultIcon, { backgroundColor: bg }]}>{icon}</View>
      <Txt size={22} weight="semibold" style={{ marginTop: 18, textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt size={14} color={colors.muted} style={{ marginTop: 6, textAlign: 'center' }}>
        {text}
      </Txt>
      <View style={{ height: 24 }} />
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0E1626', alignItems: 'center' },
  top: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, height: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  body: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: 20, justifyContent: 'center' },
  frame: { width: '100%', maxHeight: 520, aspectRatio: 3 / 4, alignSelf: 'center', borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#1C2840' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  oval: { position: 'absolute', left: '17%', right: '17%', top: '12%', bottom: '18%', borderRadius: 999, borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.85)', borderStyle: 'dashed' },
  sending: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(14,22,38,0.6)', alignItems: 'center', justifyContent: 'center' },
  actions: { alignItems: 'center', gap: 18, paddingTop: 24 },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  result: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 24, alignItems: 'center' },
  resultIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
