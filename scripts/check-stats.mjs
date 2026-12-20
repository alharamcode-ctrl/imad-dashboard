#!/usr/bin/env node
// Guards stats.json before it is committed.
//
// This repository and the site it publishes are public. stats.json may carry only
// figures that anyone can check signed out on the platform itself, and every metric
// label must name that source. This file is the allowlist: cards, keys and labels are
// pinned, so a refresh cannot quietly add a figure that lives behind a login.
import { readFileSync } from 'node:fs';

export const CARDS = [
  { id: 'eve-hub',        name: 'The Eve Hub',         platform: 'Pinterest',  emoji: '📌', accent: '#e60023', url: 'https://www.pinterest.com/theevehub10/',      source: 'Pinterest' },
  { id: 'small-wedding',  name: 'Small Wedding Notes', platform: 'Pinterest',  emoji: '💍', accent: '#c9a227', url: 'https://www.pinterest.com/smallweddingnotes/', source: 'Pinterest' },
  { id: 'hams',           name: 'همس النفس',           platform: 'YouTube',    emoji: '🎙️', accent: '#ff5a5a', url: 'https://www.youtube.com/@HamsAlNafs',          source: 'YouTube' },
  { id: 'soul-whispers',  name: 'Soul Whispers',       platform: 'YouTube EN', emoji: '🌙', accent: '#7c9cf5', url: 'https://www.youtube.com/shorts/-M0waa4XaCo',   source: 'YouTube' },
  { id: 'nabd',           name: 'نبض التقنية',          platform: 'Blogger',    emoji: '⚡', accent: '#35d0a5', url: 'https://nabdaltaqniya.blogspot.com/',          source: 'Blogger' },
  { id: 'kdp',            name: 'Amazon KDP',          platform: 'KDP',        emoji: '📚', accent: '#f5a623', url: 'https://kdp.amazon.com/bookshelf',             source: 'Amazon' },
];

const TOP_KEYS = ['updatedAt', 'updatedLabel', 'greeting', 'projects', 'waiting', 'links'];
const PROJECT_KEYS = ['id', 'name', 'platform', 'emoji', 'accent', 'metrics', 'note', 'url'];
const METRIC_KEYS = ['label', 'value'];
const WAITING_KEYS = ['title', 'detail', 'tag'];
const LINK_KEYS = ['label', 'url', 'emoji'];
const SOURCES = CARDS.map((c) => c.source);

// Figures that exist only behind a signed-in dashboard. Never in the public file.
const DENY = [
  /search\s*console/i, /analytics/i, /indexed/i, /impressions/i, /click[- ]?through/i, /\bctr\b/i,
  /weekly/i, /views\s*\/\s*أسبوع/i, /views\s*اليوم/i, /مفهرسة/, /زيارات/, /revenue/i, /earnings/i,
  /royalt/i, /sales/i, /spend/i, /spending/i, /budget/i,
];

export function validate(data) {
  const errors = [];
  const push = (m) => errors.push(m);

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return ['stats.json is not a JSON object'];
  }
  for (const k of Object.keys(data)) if (!TOP_KEYS.includes(k)) push(`unknown top-level key: ${k}`);
  if (typeof data.updatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(data.updatedAt)) push('updatedAt missing or not ISO');

  if (!Array.isArray(data.projects)) push('projects must be an array');
  else {
    if (data.projects.length !== CARDS.length) push(`expected ${CARDS.length} projects, got ${data.projects.length}`);
    CARDS.forEach((card, i) => {
      const p = data.projects[i] || {};
      for (const k of Object.keys(p)) if (!PROJECT_KEYS.includes(k)) push(`${card.id}: unknown key ${k}`);
      for (const k of ['id', 'name', 'platform', 'emoji', 'accent', 'url']) {
        if (p[k] !== card[k]) push(`${card.id}: ${k} must stay "${card[k]}" (got "${p[k]}")`);
      }
      if (!Array.isArray(p.metrics) || p.metrics.length < 1 || p.metrics.length > 3) push(`${card.id}: needs 1-3 metrics`);
      else {
        p.metrics.forEach((m, j) => {
          for (const k of Object.keys(m)) if (!METRIC_KEYS.includes(k)) push(`${card.id}[${j}]: unknown metric key ${k}`);
          if (typeof m.value !== 'string' || !m.value.trim()) push(`${card.id}[${j}]: empty value`);
          const m2 = /^(.*\S)\s*·\s*(Pinterest|YouTube|Blogger|Amazon)$/.exec(String(m.label || ''));
          if (!m2) push(`${card.id}[${j}]: label must end with " · <source>" (one of ${SOURCES.join(', ')})`);
          else if (m2[2] !== card.source) push(`${card.id}[${j}]: source must be ${card.source}`);
          const text = `${m.label} ${m.value}`;
          for (const re of DENY) if (re.test(text)) push(`${card.id}[${j}]: non-public figure (${re}): ${text}`);
        });
      }
      if (p.note !== undefined) {
        if (typeof p.note !== 'string') push(`${card.id}: note must be a string`);
        else for (const re of DENY) if (re.test(p.note)) push(`${card.id}: note carries a non-public figure (${re})`);
      }
    });
  }

  if (data.waiting !== undefined) {
    if (!Array.isArray(data.waiting)) push('waiting must be an array');
    else data.waiting.forEach((w, i) => {
      for (const k of Object.keys(w)) if (!WAITING_KEYS.includes(k)) push(`waiting[${i}]: unknown key ${k}`);
      const text = `${w.title || ''} ${w.detail || ''}`;
      if (!text.trim()) push(`waiting[${i}]: empty item`);
      for (const re of DENY) if (re.test(text)) push(`waiting[${i}]: non-public detail (${re})`);
    });
  }

  if (data.links !== undefined) {
    if (!Array.isArray(data.links)) push('links must be an array');
    else data.links.forEach((l, i) => {
      for (const k of Object.keys(l)) if (!LINK_KEYS.includes(k)) push(`links[${i}]: unknown key ${k}`);
      if (!/^https:\/\//.test(String(l.url || ''))) push(`links[${i}]: url must be https`);
      if (/example\.com/.test(String(l.url || ''))) push(`links[${i}]: placeholder link`);
    });
  }

  return errors;
}

if (process.argv[1] && process.argv[1].endsWith('check-stats.mjs')) {
  const path = process.argv[2] || 'stats.json';
  let data;
  try { data = JSON.parse(readFileSync(path, 'utf8')); }
  catch (e) { console.error(`FAIL ${path}: not valid JSON (${e.message})`); process.exit(1); }
  const errors = validate(data);
  if (errors.length) { console.error(`FAIL ${path}`); for (const e of errors) console.error(`  - ${e}`); process.exit(1); }
  console.log(`OK ${path}: public-safe, ${data.projects.length} cards`);
}
