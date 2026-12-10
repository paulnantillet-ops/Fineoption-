import { describe, expect, it } from "vitest";
import { eur, fr } from "./format";

describe("fr", () => {
  it("met une espace insécable avant la ponctuation haute et dans les guillemets", () => {
    expect(fr("Prix : 3 € ! « oui »")).toBe("Prix : 3 € ! « oui »");
  });

  it("garde un nombre avec « € » ou « % » sur la même ligne", () => {
    expect(fr("il reste 110 € pour manger")).toBe("il reste 110 € pour manger");
    expect(fr("environ 25 % plus cher")).toBe("environ 25 % plus cher");
  });

  it("ne touche pas aux prix déjà formatés", () => {
    expect(fr(eur(50.13))).toBe(eur(50.13));
  });
});
