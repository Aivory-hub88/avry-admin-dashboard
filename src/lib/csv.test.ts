import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csv", () => {
  it("keeps formulas and phone numbers as text", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("+62 812-0000-1111")).toBe('"\'+62 812-0000-1111"');
    expect(csvCell("081200001111")).toBe('"\'081200001111"');
  });

  it("leaves ordinary values alone", () => {
    expect([csvCell(-5), csvCell(0.25), csvCell("0.5"), csvCell(null)]).toEqual(['"-5"', '"0.25"', '"0.5"', '""']);
    expect(toCsv(["Name", "Sales"], [['Budi "B", S', 10]])).toBe('"Name","Sales"\r\n"Budi ""B"", S","10"');
  });
});
