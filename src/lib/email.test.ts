import { describe, expect, it } from "vitest";
import { buttonEmail } from "./email";

describe("buttonEmail", () => {
  const base = { intro: "Текст", button: "Кнопка", url: "https://example.com/x", outro: "Кінець" };

  it("екранує ім'я в HTML, щоб не можна було вставити свою розмітку", () => {
    const { html, text } = buttonEmail({ ...base, name: '<img src=x onerror="alert(1)">' });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    // у текстовій версії HTML не інтерпретується — там ім'я як є
    expect(text).toContain('<img src=x onerror="alert(1)">');
  });

  it("містить посилання і в HTML, і в текстовій версії", () => {
    const { html, text } = buttonEmail({ ...base, name: "Олена" });
    expect(html).toContain('href="https://example.com/x"');
    expect(text).toContain("Кнопка: https://example.com/x");
  });
});
