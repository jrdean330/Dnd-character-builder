#!/usr/bin/env node
/** Import spell descriptions available under the CC-BY licensed SRD datasets. */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "spells");
const EDITIONS = [
  { edition: "2014", document: "srd-2014", srd: "System Reference Document 5.1" },
  { edition: "2024", document: "srd-2024", srd: "System Reference Document 5.2.1" },
];

async function loadSpells(documentKey) {
  let url = `https://api.open5e.com/v2/spells/?document__key=${documentKey}&limit=100`;
  const records = [];
  while (url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Open5e spell request failed: ${response.status}`);
    const page = await response.json();
    records.push(...page.results);
    url = page.next;
  }
  return records;
}

await mkdir(OUT, { recursive: true });
for (const { edition, document, srd } of EDITIONS) {
  const spells = await loadSpells(document);
  const records = spells.map(spell => ({
    name: spell.name,
    level: spell.level,
    description: spell.desc || "",
    higherLevel: spell.higher_level || "",
    source: srd,
  }));
  await writeFile(path.join(OUT, `descriptions-${edition}.json`), JSON.stringify({ edition, source: srd, spells: records }) + "\n");
  console.log(`${edition}: imported ${records.length} SRD spell descriptions`);
}
