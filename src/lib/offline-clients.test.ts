import { describe, expect, it } from "vitest";
import { isOfflineEmail, offlineEmail } from "./offline-clients";

describe("offline clients", () => {
  it("створює технічну адресу, яку потім розпізнає", () => {
    const email = offlineEmail("abc");
    expect(email).toBe("client-abc@offline.invalid");
    expect(isOfflineEmail(email)).toBe(true);
  });

  it("не плутає справжні адреси з технічними", () => {
    expect(isOfflineEmail("maria@example.com")).toBe(false);
    expect(isOfflineEmail("offline.invalid@gmail.com")).toBe(false);
  });
});
