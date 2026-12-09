// Перевірка зображень для аватарок (без "use server" — звичайний модуль, покритий тестами).

export const AVATAR_MAX_BYTES = 1024 * 1024; // 1 МБ після стиснення в браузері
export const AVATAR_SIZE = 256; // px, квадрат

export type ImageType = "jpeg" | "png" | "webp";

export const IMAGE_MIME: Record<ImageType, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// Тип файлу за "магічними байтами" — першими байтами вмісту.
// Розширенню й MIME-типу з браузера довіряти не можна: їх легко підробити.
// SVG свідомо не підтримуємо: усередині SVG можна сховати JavaScript (XSS).
export function detectImageType(bytes: Uint8Array): ImageType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // WebP: "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}
