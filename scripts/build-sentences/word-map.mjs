#!/usr/bin/env node
// Builds assets/sentence-words.json: token (lower case) → vocabulary word id, for the words in
// assets/sentences.json. The sentence builder maps each token to a word deterministically, so the map
// is learned from sentences where tokens and word ids line up one to one, then reused everywhere.
// Usage: node scripts/build-sentences/word-map.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sentences = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/sentences.json'), 'utf8'));
const tokenize = (s) => s.replace(/[’`]/g, "'").match(/[A-Za-zÀ-ÿ]+'?|\d+/g) ?? [];

const map = new Map();
const uniq = (s) => [...new Set(tokenize(s.it).filter((t) => !/^\d+$/.test(t)).map((t) => t.toLowerCase()))];
// Repeat: each pass resolves sentences where the unknown tokens match the unused ids one to one, in order.
for (let pass = 0, added = 1; added && pass < 20; pass++) {
  added = 0;
  for (const s of sentences) {
    const toks = uniq(s);
    const known = new Set(toks.filter((t) => map.has(t)).map((t) => map.get(t)));
    const open = toks.filter((t) => !map.has(t));
    const ids = s.words.filter((id) => !known.has(id));
    if (open.length && open.length === ids.length && ids.length === s.words.length - known.size) {
      // Ids keep first-occurrence order; only trust it when every known token is a distinct id.
      if (toks.length - open.length !== known.size) continue;
      open.forEach((t, i) => (map.set(t, ids[i]), added++));
    }
  }
}
// "sei" is skipped by the builder as the number six, but in sentences it is almost always "you are".
if (!map.has('sei') && map.has('sono')) map.set('sei', map.get('sono'));
let total = 0, hit = 0;
for (const s of sentences) for (const t of uniq(s)) (total++, map.has(t) && hit++);
console.log(`${map.size} tokens, coverage ${((hit / total) * 100).toFixed(1)}%`);
fs.writeFileSync(path.join(ROOT, 'assets/sentence-words.json'), JSON.stringify(Object.fromEntries([...map].sort())));
