import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const filenames = {
  portfolio: /^portfolio-\d+-[0-9a-f-]+\.json$/,
  workspace: /^workspace-\d+-[0-9a-f-]+\.json$/,
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isCounter(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

// A directory may contain both formats. The revision inside a file is authoritative.
// Validate every matching file, even when a newer revision has already been found.
export function latestSnapshot<T extends { revision: number }>(
  directory: string,
  family: keyof typeof filenames,
  validate: (value: unknown) => asserts value is T,
): { file: string; data: T } | undefined {
  const seen = new Map<number, string>();
  let latest: { file: string; data: T } | undefined;
  for (const file of readdirSync(directory)) {
    if (!filenames[family].test(file)) continue;
    const text = readFileSync(join(directory, file), "utf8");
    let data: unknown;
    try {
      data = JSON.parse(text);
      validate(data);
    } catch (error) {
      // A JSON parser message can include part of the document.
      const reason = error instanceof SyntaxError ? "invalid JSON" : "invalid snapshot data";
      throw new Error(`Cannot restore ${file}: ${reason}`);
    }
    const previous = seen.get(data.revision);
    if (previous !== undefined) {
      throw new Error(`Duplicate ${family} revision ${data.revision} in ${previous} and ${file}`);
    }
    seen.set(data.revision, file);
    if (!latest || data.revision > latest.data.revision) latest = { file, data };
  }
  return latest;
}
