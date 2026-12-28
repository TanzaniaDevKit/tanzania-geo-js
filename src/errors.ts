import type { Location } from "./types.js";

/** Base class of every error this package throws on purpose. */
export class TanzaniaGeoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TanzaniaGeoError";
  }
}

/**
 * Thrown by a by-name lookup when several records share the name.
 *
 * The package never picks one for you. Narrow the lookup with `{ within }`, or
 * read the candidates from {@link AmbiguousNameError.matches}.
 */
export class AmbiguousNameError extends TanzaniaGeoError {
  /** The name that was looked up, as given. */
  readonly query: string;
  /** Every record with that name, in name order. */
  readonly matches: readonly Location[];

  constructor(query: string, matches: readonly Location[]) {
    const level = matches[0]?.level ?? "location";
    super(
      `${matches.length} ${level}s are named "${query}". ` +
        "Pass { within } to choose one, or read error.matches.",
    );
    this.name = "AmbiguousNameError";
    this.query = query;
    this.matches = matches;
  }
}
