import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

test("relative imports resolve to the same files on Windows and Linux", () => {
  const root = fileURLToPath(new URL("../src/", import.meta.url));
  const files = readdirSync(root, { recursive: true })
    .filter((name) => /\.[jt]sx?$/.test(name))
    .map((name) => join(root, name));
  const names = new Map(files.map((file) => [file.toLowerCase(), file]));
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const [, specifier] of source.matchAll(
      /(?:from\s+|import\s*\(?\s*)["'](\.[^"']+)["']/g,
    )) {
      const base = resolve(dirname(file), specifier);
      if (extname(base)) continue;
      const candidates = [".js", ".ts", ".jsx", ".tsx"].map(
        (ext) => base + ext,
      );
      const windows = candidates
        .map((path) => names.get(path.toLowerCase()))
        .find(Boolean);
      assert.equal(
        windows,
        candidates.find((path) => files.includes(path)),
        file + " imports " + specifier,
      );
    }
  }
});
