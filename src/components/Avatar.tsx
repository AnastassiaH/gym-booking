import Image from "next/image";

type AvatarProps = {
  name: string;
  image?: string | null;
  size?: number; // px
};

// Фото користувача або перша літера імені, якщо фото немає
export function Avatar({ name, image, size = 28 }: AvatarProps) {
  const style = { width: size, height: size };

  if (image) {
    return (
      <Image
        src={image}
        alt=""
        width={size}
        height={size}
        style={style}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-emerald-600 font-semibold text-white"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
