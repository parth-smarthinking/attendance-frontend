import type { FacePose } from "@/lib/types";

export const POSE_META: Record<FacePose, { label: string; hint: string }> = {
  FRONT: { label: "Front", hint: "Looking straight at the camera" },
  LEFT: { label: "Slight left", hint: "Head turned a little to the left" },
  RIGHT: { label: "Slight right", hint: "Head turned a little to the right" },
};

export const FACE_PHOTO_TYPES = ["image/jpeg", "image/png"];
export const FACE_PHOTO_MAX_MB = 5;
/** Shorter side, in pixels. */
export const FACE_PHOTO_MIN_PX = 480;

export type PhotoCheck = { ok: true; url: string } | { ok: false; url: string | null; problem: string };

/**
 * Quick checks before upload: file type, size, resolution and lighting. The server runs the full
 * check (exactly one face, sharp) on enrol and rejects a photo that fails it.
 */
export async function checkFacePhoto(file: File): Promise<PhotoCheck> {
  if (!FACE_PHOTO_TYPES.includes(file.type)) return { ok: false, url: null, problem: "Use a JPG or PNG photo." };
  if (file.size > FACE_PHOTO_MAX_MB * 1024 * 1024) return { ok: false, url: null, problem: `The photo is larger than ${FACE_PHOTO_MAX_MB} MB.` };

  const url = await readAsDataUrl(file);
  let img: HTMLImageElement;
  try {
    img = await loadImage(url);
  } catch {
    return { ok: false, url: null, problem: "This file couldn't be opened as a photo." };
  }
  if (Math.min(img.naturalWidth, img.naturalHeight) < FACE_PHOTO_MIN_PX) {
    return { ok: false, url, problem: `The photo is too small (at least ${FACE_PHOTO_MIN_PX} × ${FACE_PHOTO_MIN_PX} pixels).` };
  }
  const light = brightness(img);
  if (light < 60) return { ok: false, url, problem: "The photo is too dark. Retake it in better light." };
  if (light > 220) return { ok: false, url, problem: "The photo is too bright. Avoid direct light behind or on the face." };
  return { ok: true, url };
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Average luminance (0-255) of the centre of the photo, where the face should be. */
function brightness(img: HTMLImageElement) {
  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return 128;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  ctx.drawImage(img, w * 0.2, h * 0.15, w * 0.6, h * 0.7, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  return sum / (data.length / 4);
}
