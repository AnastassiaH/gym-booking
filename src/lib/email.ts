// Відправка листів через SMTP сервісу розсилок Brevo (лише сервер).
// SMTP_USER і SMTP_KEY — логін і ключ з кабінету Brevo (SMTP & API → SMTP). Ключ дає право
// лише надсилати листи через Brevo — доступу до самої поштової скриньки він не дає.
// EMAIL_FROM — адреса відправника, підтверджена в Brevo (Senders).
// Без цих змінних лист просто виводиться в термінал (зручно для розробки).
import nodemailer, { type Transporter } from "nodemailer";
import { isOfflineEmail } from "./offline-clients";

type Email = { to: string; subject: string; html: string; text: string };

let transporter: Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_KEY || !process.env.EMAIL_FROM) return null;
  transporter ??= nodemailer.createTransport({
    host: "smtp-relay.brevo.com",
    port: 587, // STARTTLS: з'єднання шифрується перед передачею логіна й ключа
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_KEY },
  });
  return transporter;
}

export async function sendEmail({ to, subject, html, text }: Email) {
  // Клієнтам без акаунта (технічна адреса .invalid) листів не шлемо
  // Домен .invalid (RFC 2606) не існує: це офлайн-клієнти й демо-користувачі
  if (isOfflineEmail(to) || to.toLowerCase().endsWith(".invalid")) return;
  const smtp = getTransporter();
  if (!smtp) {
    console.log(`\n📧 [лист не надіслано: немає SMTP_USER/SMTP_KEY/EMAIL_FROM]\nКому: ${to}\nТема: ${subject}\n${text}\n`);
    return;
  }
  await smtp.sendMail({ from: `"Gym Booking" <${process.env.EMAIL_FROM}>`, to, subject, html, text });
}

// Ім'я користувача вставляємо в HTML листа — екрануємо, щоб ніхто не підсунув свій HTML
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Простий лист з кнопкою: таблична верстка й inline-стилі, бо поштові клієнти не підтримують сучасний CSS
export function buttonEmail({ name, intro, button, url, outro }: { name: string; intro: string; button: string; url: string; outro: string }) {
  const html = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;font-family:Arial,sans-serif">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
      <tr><td style="font-size:20px;font-weight:bold;color:#18181b">Gym <span style="color:#059669">Booking</span></td></tr>
      <tr><td style="padding-top:24px;font-size:16px;color:#18181b">Вітаємо, ${escapeHtml(name)}!</td></tr>
      <tr><td style="padding-top:12px;font-size:15px;line-height:1.5;color:#3f3f46">${intro}</td></tr>
      <tr><td style="padding:24px 0">
        <a href="${url}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${button}</a>
      </td></tr>
      <tr><td style="font-size:13px;line-height:1.5;color:#71717a">${outro}</td></tr>
    </table>
  </td></tr>
</table>`;
  const text = `Вітаємо, ${name}!\n\n${intro}\n\n${button}: ${url}\n\n${outro}`;
  return { html, text };
}
