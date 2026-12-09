"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { removeAvatar, uploadAvatar, type ProfileState } from "@/lib/actions/profile";
import { AVATAR_SIZE } from "@/lib/image-file";
import { Avatar } from "./Avatar";

const initialState: ProfileState = { status: "idle", message: "" };
const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024; // 15 МБ — фото з телефона до стиснення

// Обрізаємо фото до квадрата по центру і зменшуємо до 256×256 у браузері.
// Так на сервер іде ~20–50 КБ замість кількох мегабайт — економимо ліміти сховища.
async function resizeToSquare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  bitmap.close();

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

  // WebP найкомпактніший; старі версії Safari його не вміють — тоді JPEG
  const webp = await toBlob("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("Не вдалося обробити фото");
  return jpeg;
}

export function AvatarUploader({ name, image }: { name: string; image: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPreparing, startTransition] = useTransition();
  const [uploadState, uploadAction, uploading] = useActionState(uploadAvatar, initialState);
  const [removeState, removeAction, removing] = useActionState(removeAvatar, initialState);

  const pending = isPreparing || uploading || removing;
  // Показуємо останній результат: або завантаження, або видалення
  const state = localError
    ? { status: "error" as const, message: localError }
    : uploadState.status !== "idle"
      ? uploadState
      : removeState;

  function handleFile(file: File | undefined) {
    if (!file) return;
    setLocalError(null);

    // Швидка перевірка в браузері — щоб одразу підказати користувачу.
    // Справжня перевірка вмісту файлу все одно відбувається на сервері.
    if (!ACCEPT.split(",").includes(file.type)) {
      setLocalError("Оберіть фото у форматі JPEG, PNG або WebP");
      return;
    }
    if (file.size > MAX_ORIGINAL_BYTES) {
      setLocalError("Фото завелике (максимум 15 МБ)");
      return;
    }

    startTransition(async () => {
      let resized: Blob;
      try {
        resized = await resizeToSquare(file);
      } catch {
        setLocalError("Не вдалося обробити фото. Спробуйте інше");
        return;
      }
      const formData = new FormData();
      formData.set("avatar", resized, "avatar");

      // Після await React "забуває", що ми в переході (transition),
      // тому оновлення стану й виклик дії знову обгортаємо в startTransition
      startTransition(() => {
        setPreview(URL.createObjectURL(resized));
        uploadAction(formData);
      });
    });
  }

  const shown = preview ?? image;

  return (
    <div className="flex flex-wrap items-center gap-5">
      {/* Прев'ю з blob: URL показуємо звичайним img — next/image для нього не потрібен */}
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" width={96} height={96} className="size-24 rounded-full object-cover" />
      ) : (
        <Avatar name={name} image={image} size={96} />
      )}

      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = ""; // щоб можна було обрати той самий файл ще раз
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {uploading || isPreparing ? "Завантажуємо…" : shown ? "Змінити фото" : "Завантажити фото"}
          </button>
          {shown && (
            <form
              action={() => {
                setPreview(null);
                removeAction();
              }}
            >
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm transition hover:border-red-500 hover:text-red-600 disabled:opacity-60 dark:border-zinc-700"
              >
                {removing ? "Видаляємо…" : "Видалити"}
              </button>
            </form>
          )}
        </div>
        <p className="text-xs text-zinc-500">JPEG, PNG або WebP. Фото обріжемо до квадрата.</p>
        <p
          aria-live="polite"
          className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}
        >
          {state.status !== "idle" && state.message}
        </p>
      </div>
    </div>
  );
}
