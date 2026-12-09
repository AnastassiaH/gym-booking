import { createAuthClient } from "better-auth/react";

// Клієнт для браузера: викликає ендпоінти /api/auth/* з React-компонентів.
// Адреса береться з поточного сайту, тож окремо її задавати не потрібно.
export const authClient = createAuthClient();
