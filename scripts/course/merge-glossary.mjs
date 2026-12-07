#!/usr/bin/env node
// Merges staged glossary additions (docs/course/_staging/glossary-*.json, one per module, written while
// modules are drafted in parallel) into content/course/glossary.json, sorted by id. A term already in
// the glossary is kept as is; a conflicting duplicate is reported so a person can choose. Merged
// staging files are deleted. `npm run course:glossary` merges every staged file;
// `npm run course:glossary -- <module id> …` merges only those modules' files (glossary-<id>*.json).

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const GLOSSARY = path.join(ROOT, "content/course/glossary.json");
const STAGING = path.join(ROOT, "docs/course/_staging");

const glossary = JSON.parse(fs.readFileSync(GLOSSARY, "utf8"));
const byId = new Map(glossary.map((t) => [t.id, t]));
const only = process.argv.slice(2);
const files = (fs.existsSync(STAGING) ? fs.readdirSync(STAGING).filter((n) => /^glossary-.*\.json$/.test(n)) : [])
  .filter((n) => !only.length || only.some((id) => n.startsWith(`glossary-${id}`)))
  .sort();
let added = 0;
for (const name of files) {
  const file = path.join(STAGING, name);
  // glossary-<module id>.json, or glossary-<module id>-a.json for a module drafted in halves.
  const owner = name.replace(/^glossary-/, "").replace(/(-[ab])?\.json$/, "");
  for (const t of JSON.parse(fs.readFileSync(file, "utf8"))) {
    const have = byId.get(t.id);
    if (!have) {
      byId.set(t.id, t);
      added++;
    } else if (have.definition !== t.definition) {
      if (t.module === owner && have.module === owner) {
        // Another module staged this term first; the module that teaches it has the last word.
        const union = (a = [], b = []) => [...new Set([...a, ...b])];
        byId.set(t.id, { ...t, aliases: union(have.aliases, t.aliases), related: union(have.related, t.related) });
        console.log(`replaced "${t.id}" with ${name}'s definition (the module that teaches it)`);
      } else console.log(`kept existing "${t.id}" (${have.module}); ${name} has a different definition:\n  ${t.definition}`);
    }
  }
  fs.rmSync(file);
}
const merged = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(GLOSSARY, `[\n${merged.map((t) => `  ${JSON.stringify(t)}`).join(",\n")}\n]\n`);
console.log(`Merged ${files.length} staging files: ${added} new terms, ${merged.length} in all.`);
