#!/usr/bin/env node
// Checks that knowledge/taxonomy.md and knowledge/taxonomy.schema.json agree:
//   1. every vocabulary table in taxonomy.md lists exactly the schema's enum values;
//   2. every ```yaml block under "## Example headers" validates against the schema;
//   3. there is one example per `type` value.
// Usage: node scripts/taxonomy-check.mjs   (exit 1 on any failure)

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TAXONOMY_MD = join(root, 'knowledge', 'taxonomy.md');
export const TAXONOMY_SCHEMA = join(root, 'knowledge', 'taxonomy.schema.json');

/** Compile the schema into a validate(header) function. */
export function compileSchema(schema) {
  // strictRequired is off: it flags `required` inside oneOf branches even though the
  // properties are declared at the top level, which is how "exactly one of scope/project" is written.
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  return ajv.compile(schema);
}

/** Split markdown into sections keyed by heading text, for headings of exactly `level` #s. */
function sections(md, level) {
  const marker = '#'.repeat(level) + ' ';
  const out = new Map();
  let current = null;
  let inFence = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('```')) inFence = !inFence;
    // A `# comment` inside a fenced block is not a heading.
    const isHeading = !inFence && /^#{1,6} /.test(line);
    const depth = isHeading ? line.indexOf(' ') : 0;
    if (isHeading && depth <= level) {
      current =
        depth === level && line.startsWith(marker) ? line.slice(marker.length).trim() : null;
      if (current !== null) out.set(current, []);
      continue;
    }
    if (current !== null) out.get(current).push(line);
  }
  return out;
}

/** First-column backticked values of each markdown table in `lines`, one array per table. */
function tables(lines) {
  const result = [];
  let rows = null;
  for (const line of lines) {
    if (line.trim().startsWith('|')) {
      if (rows === null) rows = [];
      const m = line.match(/^\s*\|\s*`([^`]+)`\s*\|/);
      if (m) rows.push(m[1]);
    } else if (rows !== null) {
      result.push(rows);
      rows = null;
    }
  }
  if (rows !== null) result.push(rows);
  return result.filter((t) => t.length > 0);
}

/** Vocabularies declared in taxonomy.md, keyed by field name. */
export function vocabulariesFromMarkdown(md) {
  const vocab = sections(md, 3);
  const get = (heading) => {
    if (!vocab.has(heading)) throw new Error(`taxonomy.md has no "### ${heading}" section`);
    return tables(vocab.get(heading));
  };
  const scopeProject = get('`scope` / `project`');
  if (scopeProject.length !== 2) {
    throw new Error('"### `scope` / `project`" must hold two tables: scope, then project');
  }
  return {
    type: get('`type`').flat(),
    scope: scopeProject[0],
    project: scopeProject[1],
    status: get('`status`').flat(),
    audience: get('`audience`').flat(),
    channel: get('`channel`').flat(),
    evidence: get('`evidence`').flat(),
    tags: get('Tags').flat(),
  };
}

/** Enum values per field from the schema. */
export function vocabulariesFromSchema(schema) {
  const p = schema.properties;
  return {
    type: p.type.enum,
    scope: p.scope.enum,
    project: p.project.enum,
    status: p.status.enum,
    audience: p.audience.items.enum,
    channel: p.channel.items.enum,
    evidence: p.evidence.enum,
    tags: p.tags.items.enum,
  };
}

/** Example headers: every ```yaml block under "## Example headers", parsed. */
export function examplesFromMarkdown(md) {
  const body = sections(md, 2).get('Example headers');
  if (!body) throw new Error('taxonomy.md has no "## Example headers" section');
  const text = body.join('\n');
  return [...text.matchAll(/```yaml\n([\s\S]*?)```/g)].map((m) => {
    const path = (m[1].match(/^#\s*(\S+)/) ?? [])[1] ?? '(no path comment)';
    return { path, header: parseYaml(m[1]) };
  });
}

function diff(a, b) {
  return a.filter((v) => !b.includes(v));
}

/** Run every check; returns a list of human-readable problems (empty = pass). */
export function check(md, schema) {
  const problems = [];
  const fromMd = vocabulariesFromMarkdown(md);
  const fromSchema = vocabulariesFromSchema(schema);
  for (const field of Object.keys(fromSchema)) {
    const onlyMd = diff(fromMd[field], fromSchema[field]);
    const onlySchema = diff(fromSchema[field], fromMd[field]);
    if (onlyMd.length)
      problems.push(`${field}: in taxonomy.md but not in schema: ${onlyMd.join(', ')}`);
    if (onlySchema.length)
      problems.push(`${field}: in schema but not in taxonomy.md: ${onlySchema.join(', ')}`);
    const dupes = fromMd[field].filter((v, i, all) => all.indexOf(v) !== i);
    if (dupes.length) problems.push(`${field}: listed twice in taxonomy.md: ${dupes.join(', ')}`);
  }

  const validate = compileSchema(schema);
  const examples = examplesFromMarkdown(md);
  for (const { path, header } of examples) {
    if (!validate(header)) {
      for (const e of validate.errors) {
        problems.push(`example ${path}: ${e.instancePath || '(header)'} ${e.message}`);
      }
    }
  }
  const covered = new Set(examples.map((e) => e.header?.type));
  const missing = fromSchema.type.filter((t) => !covered.has(t));
  if (missing.length) problems.push(`no example header for type: ${missing.join(', ')}`);
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const md = readFileSync(TAXONOMY_MD, 'utf8');
  const schema = JSON.parse(readFileSync(TAXONOMY_SCHEMA, 'utf8'));
  const problems = check(md, schema);
  if (problems.length) {
    console.error(`taxonomy check failed (${problems.length}):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  const n = examplesFromMarkdown(md).length;
  console.log(`taxonomy check passed: vocabularies match, ${n} example headers valid`);
}
