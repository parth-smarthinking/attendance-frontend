import * as Application from 'expo-application';
import { Platform } from 'react-native';

/** DEV-02: Android ID on Android, identifierForVendor on iOS. */
export async function getDeviceUid(): Promise<string> {
  if (Platform.OS === 'android') return Application.getAndroidId();
  return (await Application.getIosIdForVendorAsync()) ?? 'unknown-ios-device';
}
