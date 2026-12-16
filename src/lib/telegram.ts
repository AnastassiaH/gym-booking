// Робота з Telegram Bot API (лише сервер).
// Бот може писати тільки тим, хто сам натиснув Start у ньому: тоді ми зберігаємо chat_id.
import { randomBytes } from "node:crypto";

const API = "https://api.telegram.org";
export const TELEGRAM_LINK_TTL_MINUTES = 15;

export const isTelegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME);

// Код для посилання t.me/<бот>?start=<код>: Telegram дозволяє лише A–Z, a–z, 0–9, _ і -, до 64 символів
export const newTelegramLinkCode = () => randomBytes(18).toString("base64url");

export function telegramStartUrl(code: string) {
  return `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}`;
}

// Надіслати повідомлення. Помилки не ламають основну дію (запис, скасування) — лише пишуться в лог.
// Текст у форматі HTML Telegram: дозволені <b>, <i>, <a href="">; решту екрануємо через escapeHtml.
export async function sendTelegramMessage(chatId: string, html: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.log(`[telegram] (без токена, не надіслано) → ${chatId}: ${html}`);
    return false;
  }
  try {
    const res = await fetch(`${API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
    });
    if (!res.ok) console.error("[telegram] sendMessage", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("[telegram] sendMessage", error);
    return false;
  }
}

// Частина оновлення (update), яку надсилає Telegram на наш webhook — лише потрібні поля
export type TelegramUpdate = {
  message?: { chat: { id: number; type: string }; text?: string; from?: { first_name?: string } };
};
