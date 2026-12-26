import { useLocalSearchParams } from 'expo-router';

import { GuidedFace } from '@/components/app/GuidedFace';
import type { FaceStep } from '@/types/api';

/** Between the phone number and the OTP, the first time someone signs in on this phone. */
export default function VerifyFaceScreen() {
  const { phone, challenge, steps } = useLocalSearchParams<{ phone: string; challenge: string; steps: string }>();
  return <GuidedFace phone={phone} first={{ id: challenge, steps: steps.split(',') as FaceStep[] }} />;
}
