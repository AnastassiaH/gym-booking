// Клієнти без акаунта: тренер додає їх сам (наприклад, ті, хто записується через Telegram).
// У таблиці user email обов'язковий і унікальний, тому даємо технічну адресу в домені .invalid —
// він зарезервований стандартом (RFC 2606) і гарантовано ніде не існує: туди нічого не піде
// і ніхто не зможе з нею увійти. Акаунта (паролю чи Google) в такого клієнта немає.
export const OFFLINE_EMAIL_DOMAIN = "offline.invalid";

export const offlineEmail = (id: string) => `client-${id}@${OFFLINE_EMAIL_DOMAIN}`;

export const isOfflineEmail = (email: string) => email.toLowerCase().endsWith(`@${OFFLINE_EMAIL_DOMAIN}`);
