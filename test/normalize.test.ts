import { describe, expect, it } from "vitest";
import { searchKey } from "../src/index.js";
import { readData } from "./helpers.js";

describe("searchKey", () => {
  it.each([
    ["Morogoro", "morogoro"],
    ["  MOROGORO  ", "morogoro"],
    ["Ng'apa", "ngapa"],
    ["NG\u2019APA", "ngapa"],
    ["Dar es Salaam", "dar es salaam"],
    ["dar-es-salaam", "dar es salaam"],
    ['Dule "B"', "dule b"],
    ["S\u00e3o Tom\u00e9", "sao tome"],
    ["Sa\u0303o", "sao"],
    ["Stra\u00dfe", "strasse"],
    ["\u65e5\u672c", ""],
    ["", ""],
  ])("%j -> %j", (input, expected) => {
    expect(searchKey(input)).toBe(expected);
  });

  it("applies every entry of the published fold table", () => {
    const { map } = readData<{ map: Record<string, string> }>("search-fold.json");
    expect(Object.keys(map)).toHaveLength(176);
    for (const [accented, replacement] of Object.entries(map)) {
      expect(searchKey(`x${accented}y`), accented).toBe(`x${replacement.toLowerCase()}y`);
    }
  });

  it("does not use platform case mapping", () => {
    // U+212A KELVIN SIGN lower-cases to "k" under toLowerCase(); the contract treats it as a separator.
    expect(searchKey("a\u212Ab")).toBe("a b");
    // Characters outside the fold table act as separators.
    expect(searchKey("a\u0444b")).toBe("a b");
  });

  it("is idempotent", () => {
    for (const value of ["Mbwemkuru (Machang'anja)", "Oljoro No.5", "  A  B  "]) {
      expect(searchKey(searchKey(value))).toBe(searchKey(value));
    }
  });

  it("rejects values that are not strings", () => {
    expect(() => searchKey(42 as unknown as string)).toThrow(TypeError);
    expect(() => searchKey(null as unknown as string)).toThrow(
      "value must be a string, received null",
    );
  });
});
