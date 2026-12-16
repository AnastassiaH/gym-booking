import { describe, expect, it } from "vitest";
import { newTelegramLinkCode } from "./telegram";

describe("newTelegramLinkCode", () => {
  it("підходить для параметра start у посиланні Telegram (A–Z, a–z, 0–9, _ і -, до 64 символів)", () => {
    const code = newTelegramLinkCode();
    expect(code).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });

  it("кожного разу новий", () => {
    expect(newTelegramLinkCode()).not.toBe(newTelegramLinkCode());
  });
});
