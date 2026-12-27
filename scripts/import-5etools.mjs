#!/usr/bin/env node
/**
 * Imports the structured data folders from the public 5etools source mirrors.
 *
 * Usage: node scripts/import-5etools.mjs
 * Requires: Node.js 20+ and Git installed.
 *
 * The importer keeps 2014 and current rules in separate folders and writes a
 * manifest describing every JSON file copied. It deliberately preserves the
 * upstream folder/file structure so source-specific data is not flattened.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile, cp } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEST = path.join(ROOT, "data", "5etools");
const SOURCES = [
  { edition: "2014", repo: "https://github.com/5etools-mirror-3/5etools-2014-src.git" },
  { edition: "2024", repo: "https://github.com/5etools-mirror-3/5etools-src.git" },
];

function git(args, cwd) {
  execFileSync("git", args, { cwd, stdio: "inherit" });
}

async function listJsonFiles(dir, base = dir, found = []) {
  const { readdir, stat } = await import("node:fs/promises");
  for (const name of await readdir(dir)) {
    const full = path.join(dir, name);
    const info = await stat(full);
    if (info.isDirectory()) await listJsonFiles(full, base, found);
    else if (name.endsWith(".json")) found.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return found;
}

async function importEdition({ edition, repo }) {
  const temp = await mkdtemp(path.join(os.tmpdir(), `dnd-5etools-${edition}-`));
  const checkout = path.join(temp, "source");
  try {
    console.log(`Importing ${edition} data from ${repo}`);
    git(["clone", "--depth", "1", "--filter=blob:none", "--sparse", repo, checkout], temp);
    git(["sparse-checkout", "set", "data"], checkout);

    const sourceData = path.join(checkout, "data");
    const destination = path.join(DEST, edition);
    await mkdir(destination, { recursive: true });
    await cp(sourceData, destination, { recursive: true, force: true });

    const files = (await listJsonFiles(destination)).sort();
    const manifest = {
      edition,
      source: repo,
      importedAt: new Date().toISOString(),
      fileCount: files.length,
      files,
    };
    await writeFile(path.join(destination, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    console.log(`Imported ${files.length} JSON files for ${edition}.`);
    return manifest;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function writeSpellClassLookup(edition) {
  const sourcePath = path.join(DEST, edition, "generated", "gendata-spell-source-lookup.json");
  const source = JSON.parse(await readFile(sourcePath, "utf8"));
  const spells = {};
  for (const [spellSource, sourceSpells] of Object.entries(source)) {
    for (const [name, references] of Object.entries(sourceSpells || {})) {
      const classes = new Set();
      const subclasses = {};
      for (const classLists of Object.values(references.class || {})) {
        for (const [className, included] of Object.entries(classLists || {})) if (included) classes.add(className);
      }
      for (const classSources of Object.values(references.subclass || {})) {
        for (const [className, subclassSources] of Object.entries(classSources || {})) {
          for (const subclassList of Object.values(subclassSources || {})) {
            for (const [subclassName, included] of Object.entries(subclassList || {})) {
              if (!included) continue;
              (subclasses[className] ||= new Set()).add(subclassName);
            }
          }
        }
      }
      spells[`${name.toLowerCase()}|${spellSource.toLowerCase()}`] = {
        classes: [...classes].sort(),
        subclasses: Object.fromEntries(Object.entries(subclasses).map(([className, names]) => [className, [...names].sort()])),
      };
    }
  }
  await writeFile(path.join(ROOT, "data", "spells", `class-lists-${edition}.json`), JSON.stringify({ edition, spells }) + "\n");
}

const manifests = [];
for (const source of SOURCES) {
  manifests.push(await importEdition(source));
  await writeSpellClassLookup(source.edition);
}
await mkdir(DEST, { recursive: true });
await writeFile(path.join(DEST, "manifest.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  editions: manifests.map(({ edition, fileCount, source }) => ({ edition, fileCount, source })),
}, null, 2) + "\n");
console.log("5etools data import complete.");
