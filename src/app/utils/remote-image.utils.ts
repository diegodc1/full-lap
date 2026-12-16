/**
 * Circuit photos are full-size files in Supabase Storage, whose own resizing is off on our plan,
 * so the Vercel image optimizer resizes them. Keep these values in step with `images` in vercel.json.
 */
export const IMAGE_WIDTHS = [320, 640, 960, 1280, 1920] as const;
export const IMAGE_QUALITY = 70;
const RESIZABLE = /^https:\/\/jenjqjjctlnbtekaehvz\.supabase\.co\/storage\/v1\/object\/public\/category-images\/circuits\/photos\/[^?#]+$/;
const FALLBACK_WIDTH = 960;

export interface ResponsiveImage {
  src: string;
  srcset: string;
}

export const resizedImageUrl = (src: string, width: number): string =>
  `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=${IMAGE_QUALITY}`;

/** The resized versions of a circuit photo, or null for any other image, which is shown as is. */
export function responsiveImage(src: string): ResponsiveImage | null {
  if (!RESIZABLE.test(src)) return null;
  return {
    src: resizedImageUrl(src, FALLBACK_WIDTH),
    srcset: IMAGE_WIDTHS.map(w => `${resizedImageUrl(src, w)} ${w}w`).join(', '),
  };
}
