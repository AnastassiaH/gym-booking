import { headers } from "next/headers";

// Повна адреса сайту з поточного запиту: локально http://localhost:3000,
// на Vercel — https://gym-booking-eight.vercel.app (або адреса preview-деплою).
// headers() — runtime API, тому викликати лише всередині <Suspense>.
export async function getSiteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = h.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  return `${protocol}://${host}`;
}
