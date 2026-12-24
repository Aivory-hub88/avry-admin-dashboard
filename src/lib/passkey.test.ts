import { describe, expect, it } from "vitest";
import { passkeySignInUrl } from "./passkey";

describe("passkeySignInUrl", () => {
  it("sends the aivory.id addresses to aivory.uk, keeping the page to return to", () => {
    expect(passkeySignInUrl("admin.aivory.id", "/dashboard/partner-pins")).toBe(
      "https://aivory.uk/admin/signin?passkey=1&next=%2Fdashboard%2Fpartner-pins"
    );
    expect(passkeySignInUrl("aivory.id", null)).toBe("https://aivory.uk/admin/signin?passkey=1");
  });

  it("stays put where passkeys work", () => {
    expect(passkeySignInUrl("aivory.uk", null)).toBeNull();
    expect(passkeySignInUrl("localhost", null)).toBeNull();
    expect(passkeySignInUrl("notaivory.id", null)).toBeNull();
  });
});
