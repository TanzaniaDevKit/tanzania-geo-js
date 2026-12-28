import { AmbiguousNameError } from "./errors.js";
import { assertString, searchKey } from "./normalize.js";
import type { Index } from "./store.js";
import type { Location, NameOptions, SearchOptions } from "./types.js";

/** True when `record` lies inside the region or district `ancestorId`. */
function isWithin(record: Location, ancestorId: string): boolean {
  if (record.level === "ward") {
    return record.districtId === ancestorId || record.regionId === ancestorId;
  }
  return record.level === "district" && record.regionId === ancestorId;
}

function readWithin(options: NameOptions | SearchOptions | undefined): string | undefined {
  const within = options?.within;
  if (within === undefined || within === null) return undefined;
  assertString(within, "options.within");
  return within;
}

function readLimit(options: SearchOptions | undefined): number {
  const limit = options?.limit;
  if (limit === undefined || limit === null) return Number.POSITIVE_INFINITY;
  if (typeof limit !== "number") {
    throw new TypeError(`options.limit must be a number, received ${typeof limit}`);
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`options.limit must be an integer of 1 or more, received ${limit}`);
  }
  return limit;
}

/** Levenshtein distance; stops early once it must exceed `max`. */
function editDistance(a: string, b: string, max: number): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      const value = Math.min(
        (previous[j] as number) + 1,
        (current[j - 1] as number) + 1,
        (previous[j - 1] as number) + cost,
      );
      current.push(value);
      if (value < best) best = value;
    }
    if (best > max) return max + 1;
    previous = current;
  }
  return previous[b.length] as number;
}

/** How many edits a fuzzy match may be away, by query length. */
function tolerance(queryKey: string): number {
  if (queryKey.length < 4) return 0;
  return queryKey.length < 8 ? 1 : 2;
}

interface Hit<T> {
  rank: number;
  distance: number;
  level: number;
  key: string;
  record: T;
}

/** Implements the ranking in the API contract. `indexes` are in level order. */
export function search<T extends Location>(
  indexes: readonly Index<T>[],
  query: string,
  options: SearchOptions | undefined,
): T[] {
  assertString(query, "query");
  const limit = readLimit(options);
  const within = readWithin(options);
  const q = searchKey(query);
  if (q === "") return [];
  const allowed = options?.fuzzy === true ? tolerance(q) : 0;
  const laterWord = ` ${q}`;

  const hits: Hit<T>[] = [];
  indexes.forEach((index, level) => {
    for (let i = 0; i < index.list.length; i++) {
      const record = index.list[i] as T;
      if (within !== undefined && !isWithin(record, within)) continue;
      const key = index.keys[i] as string;
      let rank: number;
      let distance = 0;
      if (key === q) rank = 0;
      else if (key.startsWith(q)) rank = 1;
      else if (key.includes(laterWord)) rank = 2;
      else if (key.includes(q)) rank = 3;
      else if (allowed > 0 && Math.abs(key.length - q.length) <= allowed) {
        distance = editDistance(q, key, allowed);
        if (distance > allowed) continue;
        rank = 4;
      } else continue;
      hits.push({ rank, distance, level, key, record });
    }
  });

  hits.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.distance !== b.distance) return a.distance - b.distance;
    if (a.level !== b.level) return a.level - b.level;
    if (a.key !== b.key) return a.key < b.key ? -1 : 1;
    return a.record.id < b.record.id ? -1 : a.record.id > b.record.id ? 1 : 0;
  });
  const results = hits.map((hit) => hit.record);
  return results.length > limit ? results.slice(0, limit) : results;
}

/** The single record with this name, `null` if none, or an error if several. */
export function findByName<T extends Location>(
  index: Index<T>,
  name: string,
  options: NameOptions | undefined,
): T | null {
  assertString(name, "name");
  const within = readWithin(options);
  const key = searchKey(name);
  if (key === "") return null;
  const matches: T[] = [];
  for (let i = 0; i < index.list.length; i++) {
    if (index.keys[i] !== key) continue;
    const record = index.list[i] as T;
    if (within === undefined || isWithin(record, within)) matches.push(record);
  }
  if (matches.length > 1) throw new AmbiguousNameError(name, matches);
  return matches[0] ?? null;
}
