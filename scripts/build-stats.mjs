#!/usr/bin/env node
// Builds stats.json from an inputs file. Card names, links, colours and the metric
// sources are pinned here; inputs can only supply values for those cards. Nothing an
// input carries outside this shape can reach the public file.
import { readFileSync, writeFileSync } from 'node:fs';
import { CARDS, validate } from './check-stats.mjs';

const [inputsPath, outPath = 'stats.json'] = process.argv.slice(2);
if (!inputsPath) { console.error('usage: node build-stats.mjs inputs.json [stats.json]'); process.exit(2); }

const inputs = JSON.parse(readFileSync(inputsPath, 'utf8'));
const known = new Set(CARDS.map((c) => c.id));
for (const id of Object.keys(inputs.projects || {})) {
  if (!known.has(id)) { console.error(`unknown project id in inputs: ${id}`); process.exit(2); }
}

const projects = CARDS.map((card) => {
  const src = inputs.projects?.[card.id];
  if (!src) { console.error(`inputs missing project: ${card.id}`); process.exit(2); }
  const metrics = (src.metrics || []).map((m) => {
    const extra = Object.keys(m).filter((k) => k !== 'label' && k !== 'value');
    if (extra.length) { console.error(`${card.id}: metric carries extra fields: ${extra.join(',')}`); process.exit(2); }
    return { label: `${String(m.label).replace(/\s*·\s*\w+$/, '')} · ${card.source}`, value: String(m.value) };
  });
  const out = { id: card.id, name: card.name, platform: card.platform, emoji: card.emoji, accent: card.accent, metrics };
  if (src.note) out.note = String(src.note);
  out.url = card.url;
  return out;
});

const data = { updatedAt: inputs.updatedAt, updatedLabel: inputs.updatedLabel, greeting: inputs.greeting, projects };
if (inputs.waiting) data.waiting = inputs.waiting;
if (inputs.links) data.links = inputs.links;

const errors = validate(data);
if (errors.length) { console.error('refusing to write:'); for (const e of errors) console.error(`  - ${e}`); process.exit(1); }
writeFileSync(outPath, JSON.stringify(data, null, 2) + '\n');
console.log(`wrote ${outPath}`);
