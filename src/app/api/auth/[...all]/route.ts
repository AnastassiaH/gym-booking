import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Усі запити на /api/auth/* (вхід, реєстрація, вихід, отримання сесії)
// обробляє Better Auth
export const { GET, POST } = toNextJsHandler(auth);
