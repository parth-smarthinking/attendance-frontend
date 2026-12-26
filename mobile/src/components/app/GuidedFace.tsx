import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, CameraOff, CircleCheck, ScanFace, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Txt } from '@/components/ui';
import { MAX_CONTENT_WIDTH, colors, radius } from '@/constants/theme';
import { sendOtp, type UploadFile } from '@/lib/api/endpoints';
import { errorMessage, toApiError } from '@/lib/api/errors';
import { startMyFace, startSignInFace, submitMyFace, submitSignInFace } from '@/lib/api/face';
import { keys } from '@/lib/api/queries';
import { queryClient } from '@/lib/api/query-client';
import { prepareSelfie } from '@/lib/attendance/selfie';
import { isDevSimulator } from '@/lib/device/integrity';
import { signInPushToken } from '@/lib/notifications/push';
import type { FaceStep } from '@/types/api';

export type Challenge = { id: string; steps: FaceStep[] };
type Phase = 'loading' | 'camera' | 'saving' | 'sending' | 'failed' | 'verified' | 'done';

const ASK: Record<FaceStep, string> = {
  CENTER: 'Look straight at the camera',
  LEFT: 'Turn your head a little to your left',
  RIGHT: 'Turn your head a little to your right',
};
const SHORT: Record<FaceStep, string> = { CENTER: 'Straight', LEFT: 'Left', RIGHT: 'Right' };

/**
 * Guided face photos: straight, left and right, in the order the server asks.
 * With `phone` (and the steps the server already gave): before the OTP of a first sign-in on this phone. Without: from Home, for the signed-in account.
 */
export function GuidedFace({ phone, first }: { phone?: string; first?: Challenge }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraFailed, setCameraFailed] = useState(isDevSimulator);
  const [cameraReady, setCameraReady] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(first ?? null);
  const [phase, setPhase] = useState<Phase>(challenge ? 'camera' : 'loading');
  const [photos, setPhotos] = useState<Partial<Record<FaceStep, UploadFile>>>({});
  const [error, setError] = useState<string | null>(null);
  const camera = useRef<CameraView>(null);

  const current = challenge?.steps.find((s) => !photos[s]) ?? null;

  /** New steps from the server: at the start from Home, or when the old ones expired. */
  async function begin(message: string | null = null) {
    setPhase('loading');
    setPhotos({});
    setError(message);
    try {
      if (phone) {
        const next = await startSignInFace(phone);
        if (next.step === 'OTP') return await toOtp();
        setChallenge({ id: next.challenge_id, steps: next.steps });
      } else {
        const next = await startMyFace();
        setChallenge({ id: next.challenge_id, steps: next.steps });
      }
      setPhase('camera');
    } catch (e) {
      setChallenge(null);
      setError(errorMessage(e));
      setPhase('failed');
    }
  }

  const beginRef = useRef(begin);
  useEffect(() => {
    beginRef.current = begin;
  });
  const hasChallenge = !!challenge;
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!hasChallenge) void beginRef.current();
  }, [hasChallenge]);

  async function capture() {
    if (phase !== 'camera' || !camera.current || !challenge || !current) return;
    setPhase('saving');
    setError(null);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (!pic?.uri) throw new Error('No photo');
      const all = { ...photos, [current]: await prepareSelfie(pic.uri) };
      setPhotos(all);
      if (challenge.steps.every((s) => all[s])) await submit(challenge, all);
      else setPhase('camera');
    } catch {
      setError('The camera could not take a photo. Try again.');
      setPhase('camera');
    }
  }

  async function submit(c: Challenge, all: Partial<Record<FaceStep, UploadFile>>) {
    setPhase('sending');
    setError(null);
    const files = c.steps.flatMap((s) => all[s] ?? []);
    try {
      if (phone) await submitSignInFace(phone, c.id, files);
      else {
        await submitMyFace(c.id, files);
        void queryClient.invalidateQueries({ queryKey: keys.today });
      }
    } catch (e) {
      const err = toApiError(e);
      if (err.code === 'FACE_CHALLENGE_EXPIRED') return begin('That took too long. Take the 3 photos again.');
      setError(errorMessage(err));
      if (err.code === 'VALIDATION_ERROR') {
        // Only the refused photo is taken again; without a step the 3 photos do not belong together.
        const step = err.details?.step as FaceStep | undefined;
        setPhotos(step ? { ...all, [step]: undefined } : {});
        return setPhase('camera');
      }
      return setPhase('failed'); // the photos are kept, so sending can be tried again
    }
    if (phone) return toOtp();
    setPhase('done');
  }

  /** The face step is done: ask for the code. */
  async function toOtp() {
    if (!phone) return;
    setPhase('sending');
    setError(null);
    try {
      const res = await sendOtp(phone, await signInPushToken());
      router.replace({ pathname: '/otp', params: { phone, resend: String(res.resend_after) } });
    } catch (e) {
      setError(errorMessage(e));
      setPhase('verified');
    }
  }

  function retry() {
    if (phase === 'verified') return void toOtp();
    if (challenge && challenge.steps.every((s) => photos[s])) return void submit(challenge, photos);
    void begin();
  }

  const close = () => router.back();
  const asking = phase === 'camera' && permission && !permission.granted;
  const preview = challenge && !current ? photos[challenge.steps[challenge.steps.length - 1]] : undefined;
  const busy = phase === 'loading' || phase === 'sending';

  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Pressable onPress={close} accessibilityLabel="Close" hitSlop={10} style={styles.close}>
          <X size={22} color="#fff" />
        </Pressable>
        <Txt size={17} weight="semibold" color="#fff">
          Verify your face
        </Txt>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={{ alignSelf: 'stretch' }} contentContainerStyle={styles.scroll}>
        <View style={styles.body}>
          {phase === 'done' ? (
            <View style={styles.result}>
              <View style={styles.resultIcon}>
                <CircleCheck size={44} color={colors.success} />
              </View>
              <Txt size={22} weight="semibold" style={{ marginTop: 18, textAlign: 'center' }}>
                Photos sent
              </Txt>
              <Txt size={14} color={colors.muted} style={{ marginTop: 6, marginBottom: 24, textAlign: 'center' }}>
                Your admin will check them. You can check in after they are approved.
              </Txt>
              <Button title="Back to home" size="lg" onPress={close} style={{ alignSelf: 'stretch' }} />
            </View>
          ) : (
            <>
              {challenge && (
                <View style={styles.steps}>
                  {challenge.steps.map((s) => (
                    <View key={s} style={[styles.step, s === current && styles.stepNow, !!photos[s] && styles.stepDone]}>
                      {photos[s] && <CircleCheck size={14} color="#fff" />}
                      <Txt size={12.5} weight="medium" color="#fff">
                        {SHORT[s]}
                      </Txt>
                    </View>
                  ))}
                </View>
              )}

              {/* The height keeps the shutter on the screen on small phones and on a tablet held sideways. */}
              <View style={[styles.frame, { height: Math.min(480, Math.max(260, height * 0.5)) }]}>
                {preview ? (
                  <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : permission?.granted && !cameraFailed && challenge ? (
                  // Without `mirror` the saved photo is not mirrored; the preview still looks like a mirror.
                  <CameraView
                    ref={camera}
                    style={StyleSheet.absoluteFill}
                    facing="front"
                    animateShutter
                    onCameraReady={() => setCameraReady(true)}
                    onMountError={() => setCameraFailed(true)}
                  />
                ) : (
                  <View style={styles.placeholder}>
                    {cameraFailed || asking ? <CameraOff size={40} color="rgba(255,255,255,0.7)" /> : <ScanFace size={64} color="rgba(255,255,255,0.35)" />}
                    {cameraFailed && (
                      <Txt size={13} color="rgba(255,255,255,0.75)" style={{ marginTop: 12, textAlign: 'center' }}>
                        The camera is not available.
                      </Txt>
                    )}
                  </View>
                )}
                {!preview && <View style={styles.oval} pointerEvents="none" />}
                {/* The preview is a mirror: the person's own left is on the left. */}
                {phase === 'camera' && current === 'LEFT' && <ArrowLeft size={44} color="#fff" style={[styles.arrow, { left: 12 }]} />}
                {phase === 'camera' && current === 'RIGHT' && <ArrowRight size={44} color="#fff" style={[styles.arrow, { right: 12 }]} />}
                {busy && (
                  <View style={styles.sending}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Txt size={14} weight="medium" color="#fff" style={{ marginTop: 12 }}>
                      {phase === 'loading' ? 'Getting ready…' : 'Checking your photos…'}
                    </Txt>
                  </View>
                )}
              </View>

              {error && (
                <View style={styles.error}>
                  <Txt size={13.5} weight="medium" color={colors.dangerInk} style={{ textAlign: 'center' }}>
                    {error}
                  </Txt>
                </View>
              )}

              <View style={styles.actions}>
                {asking ? (
                  <>
                    <Txt size={13.5} color="rgba(255,255,255,0.8)" style={{ textAlign: 'center' }}>
                      Allow the camera to take your face photos.
                    </Txt>
                    <Button
                      title={permission.canAskAgain ? 'Allow camera' : 'Open Settings'}
                      size="lg"
                      onPress={() => (permission.canAskAgain ? void requestPermission() : void Linking.openSettings())}
                      style={{ alignSelf: 'stretch' }}
                    />
                  </>
                ) : phase === 'failed' || phase === 'verified' ? (
                  <Button title={phase === 'verified' ? 'Send code' : 'Try again'} size="lg" onPress={retry} style={{ alignSelf: 'stretch' }} />
                ) : cameraFailed ? (
                  <Button title="Close" size="lg" variant="secondary" onPress={close} style={{ alignSelf: 'stretch' }} />
                ) : (
                  current &&
                  (phase === 'camera' || phase === 'saving') && (
                    <>
                      <Txt size={18} weight="semibold" color="#fff" style={{ textAlign: 'center' }}>
                        {ASK[current]}
                      </Txt>
                      <Txt size={13} color="rgba(255,255,255,0.75)" style={{ textAlign: 'center', marginTop: -10 }}>
                        Keep your whole face inside the oval, in good light
                      </Txt>
                      <Pressable
                        onPress={() => void capture()}
                        disabled={phase === 'saving' || !cameraReady}
                        accessibilityRole="button"
                        accessibilityLabel="Take photo"
                        style={({ pressed }) => [styles.shutter, (phase === 'saving' || !cameraReady) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.94 }] }]}
                      >
                        <View style={styles.shutterInner} />
                      </Pressable>
                    </>
                  )
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0E1626', alignItems: 'center' },
  top: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, height: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 16 },
  body: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: 20 },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 14 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.12)' },
  stepNow: { backgroundColor: colors.primary },
  stepDone: { backgroundColor: colors.success },
  frame: { aspectRatio: 3 / 4, maxWidth: '100%', alignSelf: 'center', borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#1C2840' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  oval: { position: 'absolute', left: '17%', right: '17%', top: '12%', bottom: '18%', borderRadius: 999, borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.85)', borderStyle: 'dashed' },
  arrow: { position: 'absolute', top: '42%' },
  sending: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(14,22,38,0.6)', alignItems: 'center', justifyContent: 'center' },
  error: { marginTop: 14, backgroundColor: colors.dangerSoft, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  actions: { alignItems: 'center', gap: 18, paddingTop: 18 },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  result: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 24, alignItems: 'center' },
  resultIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successSoft },
});
