import { describe, expect, it } from "vitest";
import { canBan, canSetAdmin } from "./admin-permissions";

const superAdmin = { id: "s", role: "client", adminRole: "super_admin", email: "s@mail.com" };
const admin = { id: "a", role: "trainer", adminRole: "admin", email: "a@mail.com" }; // тренер-адмін
const admin2 = { id: "a2", role: "client", adminRole: "admin", email: "a2@mail.com" };
const legacySuper = { id: "ls", role: "super_admin", adminRole: null, email: "ls@mail.com" }; // до міграції
const trainer = { id: "t", role: "trainer", adminRole: null, email: "t@mail.com" };
const client = { id: "c", role: "client", adminRole: null, email: "c@mail.com" };
const offline = { id: "o", role: "client", adminRole: null, email: "client-1@offline.invalid" };

describe("canBan", () => {
  it("адмін блокує клієнтів і тренерів", () => {
    expect(canBan(admin, client)).toBe(true);
    expect(canBan(admin, trainer)).toBe(true);
  });

  it("інших адмінів блокує лише супер-адмін", () => {
    expect(canBan(admin, admin2)).toBe(false);
    expect(canBan(superAdmin, admin)).toBe(true);
  });

  it("не можна заблокувати себе, супер-адміна чи технічний акаунт", () => {
    expect(canBan(admin, admin)).toBe(false);
    expect(canBan(admin, superAdmin)).toBe(false);
    expect(canBan(superAdmin, offline)).toBe(false);
  });

  it("звичайні користувачі не блокують нікого", () => {
    expect(canBan(client, trainer)).toBe(false);
    expect(canBan(trainer, client)).toBe(false);
  });

  it("стара роль super_admin (до міграції) теж працює", () => {
    expect(canBan(legacySuper, admin)).toBe(true);
  });
});

describe("canSetAdmin", () => {
  it("супер-адмін робить адміном і клієнта, і тренера", () => {
    expect(canSetAdmin(superAdmin, client, true)).toBe(true);
    expect(canSetAdmin(superAdmin, trainer, true)).toBe(true);
  });

  it("супер-адмін забирає права адміна", () => {
    expect(canSetAdmin(superAdmin, admin, false)).toBe(true);
    expect(canSetAdmin(superAdmin, client, false)).toBe(false); // забирати нічого
  });

  it("звичайний адмін права не видає", () => {
    expect(canSetAdmin(admin, client, true)).toBe(false);
  });

  it("не можна змінити права собі, супер-адміну чи технічному акаунту", () => {
    expect(canSetAdmin(superAdmin, superAdmin, false)).toBe(false);
    expect(canSetAdmin(superAdmin, legacySuper, false)).toBe(false);
    expect(canSetAdmin(superAdmin, offline, true)).toBe(false);
  });
});
