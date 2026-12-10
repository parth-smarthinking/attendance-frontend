import { Asset } from 'expo-asset';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { UploadFile } from '@/lib/api/endpoints';

/**
 * The server takes JPEG or PNG up to 2 MB. Phone cameras produce several MB, so every selfie is scaled to
 * 720 px wide and saved as JPEG (about 100 KB), which is plenty for face matching.
 */
export async function prepareSelfie(uri: string): Promise<UploadFile> {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: 720 }).renderAsync();
  const out = await ref.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return { uri: out.uri, name: 'selfie.jpg', type: 'image/jpeg' };
}

/** Development builds on a simulator have no camera: a bundled sample photo stands in for the selfie. */
export async function sampleSelfie(): Promise<UploadFile> {
  const asset = Asset.fromModule(require('../../../assets/dev/sample-selfie.jpg'));
  await asset.downloadAsync();
  return { uri: asset.localUri ?? asset.uri, name: 'selfie.jpg', type: 'image/jpeg' };
}
