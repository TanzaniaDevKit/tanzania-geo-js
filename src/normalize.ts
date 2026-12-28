import { FOLD } from "./generated/fold.js";

let foldTable: Map<string, string> | undefined;

function fold(char: string): string {
  if (!foldTable) {
    foldTable = new Map();
    for (const group of FOLD.split(";")) {
      const colon = group.indexOf(":");
      const replacement = group.slice(0, colon);
      for (const accented of group.slice(colon + 1)) foldTable.set(accented, replacement);
    }
  }
  return foldTable.get(char) ?? char;
}

function asciiLower(char: string): string {
  return String.fromCharCode(char.charCodeAt(0) + 32);
}

export function assertString(value: unknown, parameter: string): asserts value is string {
  if (typeof value !== "string") {
    throw new TypeError(
      `${parameter} must be a string, received ${value === null ? "null" : typeof value}`,
    );
  }
}

/**
 * The normalised form used to match and sort names: case-insensitive,
 * accent-insensitive and apostrophe-insensitive.
 *
 * `searchKey("NG’APA") === searchKey("ngapa")`
 *
 * It is identical in every TanzaniaGeo SDK. It deliberately avoids
 * `String.prototype.normalize` and `toLowerCase`, whose results for unusual
 * input differ between platforms.
 */
export function searchKey(value: string): string {
  assertString(value, "value");
  return value
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u00c0-\u017f]/g, fold)
    .replace(/[A-Z]/g, asciiLower)
    .replace(/['"\u2018\u2019\u02bc`\u00b4]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
