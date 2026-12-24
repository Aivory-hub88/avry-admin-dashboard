import { describe, expect, it } from "vitest";
import { generatePassword } from "./password";

describe("generatePassword", () => {
  it("always has every kind of character and never repeats", () => {
    const made = Array.from({ length: 500 }, () => generatePassword());
    for (const p of made) {
      expect(p).toHaveLength(16);
      for (const kind of [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/]) expect(p).toMatch(kind);
      expect(p).not.toMatch(/[0O1lI]/);
    }
    expect(new Set(made).size).toBe(500);
  });
});
