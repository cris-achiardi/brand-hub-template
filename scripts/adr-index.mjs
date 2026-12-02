#!/usr/bin/env node
/**
 * `pnpm adr-index`        — regenerate the ADR index table in docs/ADR/README.md.
 * `pnpm adr-index:check`  — regenerate in memory and exit 1 if the README differs.
 *
 * The index is derived from the records, never typed:
 *   - number  from the filename prefix (`NNNN-kebab-title.md`)
 *   - title   from the H1, with the `ADR NNNN — ` prefix stripped
 *   - status  from the `- **Status:** <value>` header line
 * so the table cannot claim a status the record does not have.
 *
 * Exits 1 (in both modes) when a record has no H1, has no Status line, or shares its number with
 * another record. `0000-template.md` is the shape, not a decision, and is skipped.
 *
 * The check compares the whole README byte for byte against the regenerated text. This repo has no
 * Markdown formatter that owns table padding, so the generator's output is canonical and any manual
 * edit inside the generated region is drift. If a formatter (e.g. Prettier) is added later, switch
 * the comparison to parsed rows, otherwise the formatter's column alignment will fail the check.
 *
 * Node 24, no dependencies.
 */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ADR_DIR = join(REPO_ROOT, 'docs', 'ADR');
const README = join(ADR_DIR, 'README.md');
const START = '<!-- adr-index:start -->';
const END = '<!-- adr-index:end -->';
const RECORD_FILE = /^(\d{4})-.+\.md$/;
const TEMPLATE = '0000-template.md';

const check = process.argv.includes('--check');

function fail(lines) {
  console.error(['adr-index failed:', ...[lines].flat().map((l) => `  ${l}`)].join('\n'));
  process.exit(1);
}

/**
 * Drop fenced code blocks and HTML comment blocks, so an example inside a record (a fenced
 * `- **Status:** Draft`, a fenced `# Heading`, a commented-out header) can never stand in for the
 * record's own H1 or Status line.
 *
 * A comment block follows the CommonMark HTML-block rule (type 2): it starts only on a line whose
 * first text is `<!--`, after at most 3 spaces of indent, and it runs through the end of the first
 * line containing `-->` (the whole line, including anything after `-->`). A `<!--` elsewhere on a
 * line (inside a `code span`, after a `\` escape, mid-sentence) does not start a block, so it can
 * never swallow the Status line below it. An inline comment that survives here is removed from the
 * Status value by `statusValue`.
 *
 * One pass, one state: prose, inside a fence, or inside a comment block. Fence markers inside a
 * comment block are inert, and comment delimiters inside a fence are inert, as they are when GitHub
 * renders it.
 */
function stripNonProse(text) {
  const out = [];
  let fence = null; // the opening fence run (``` or ~~~, 3+ chars) while inside a block
  let inComment = false;
  for (const line of text.split('\n')) {
    if (inComment) {
      if (line.includes('-->')) inComment = false;
      continue;
    }
    const m = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      // A block closes on a run of the same character, at least as long, with nothing after it.
      const closes = m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim();
      if (closes) fence = null;
      continue;
    }
    if (m) {
      fence = m[1];
      continue;
    }
    const open = line.match(/^ {0,3}<!--/);
    if (open) {
      // The block may close on its own opening line, but not inside the `<!--` itself (`<!-->`).
      if (!line.slice(open[0].length).includes('-->')) inComment = true;
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

/**
 * The Status value without inline HTML comments: `Draft <!-- revisit -->` -> `Draft`. A comment
 * that opens on the line and does not close there is cut at its `<!--`.
 */
function statusValue(raw) {
  return raw
    .replace(/<!--.*?-->/g, '')
    .replace(/<!--.*$/, '')
    .trim();
}

/** Every record, in number order. Collects all problems before failing, so one run shows them all. */
function readRecords() {
  const problems = [];
  const records = readdirSync(ADR_DIR)
    .filter((f) => RECORD_FILE.test(f) && f !== TEMPLATE)
    .sort() // zero-padded prefixes, so a code-point sort is numeric order
    .map((file) => {
      const text = stripNonProse(readFileSync(join(ADR_DIR, file), 'utf8').replace(/\r\n/g, '\n'));
      const num = file.match(RECORD_FILE)[1];

      const h1 = text.match(/^#[ \t]+(.+?)[ \t]*$/m);
      if (!h1) problems.push(`${file}: no H1 heading, cannot derive a title.`);
      // "ADR 0001 — Title" -> "Title". Em dash, en dash or hyphen.
      const title = h1 ? h1[1].replace(/^ADR\s+\d{4}\s*[—–-]\s*/, '').trim() : '';

      const statusLine = text.match(/^-[ \t]+\*\*Status:\*\*[ \t]*(.*?)[ \t]*$/m);
      const status = statusLine ? statusValue(statusLine[1]) : '';
      if (!status) {
        problems.push(`${file}: no "- **Status:** <value>" line, cannot derive a status.`);
      }

      if (title.includes('|') || status.includes('|')) {
        problems.push(`${file}: title or status contains "|", which would break the table.`);
      }

      return { num, file, title, status };
    });

  const byNum = Map.groupBy(records, (r) => r.num);
  for (const [num, group] of byNum) {
    if (group.length > 1) {
      problems.push(
        `number ${num} is used by ${group.length} records: ${group.map((r) => r.file).join(', ')}`,
      );
    }
  }

  if (problems.length) fail(problems);
  return records;
}

function renderTable(records) {
  if (!records.length) {
    return ['| # | Title | Status |', '| --- | --- | --- |', '| — | _no records yet_ | — |'].join(
      '\n',
    );
  }
  const rows = records.map((r) => `| [${r.num}](./${r.file}) | ${r.title} | ${r.status} |`);
  return ['| # | Title | Status |', '| --- | --- | --- |', ...rows].join('\n');
}

/** Data rows of a table region, as trimmed strings (header and separator dropped). */
function rowsOf(region) {
  return region
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|'))
    .slice(2);
}

const raw = readFileSync(README, 'utf8');
const readme = raw.replace(/\r\n/g, '\n');
const startAt = readme.indexOf(START);
const endAt = readme.indexOf(END);
if (
  startAt === -1 ||
  endAt === -1 ||
  endAt < startAt ||
  readme.indexOf(START, startAt + 1) !== -1 ||
  readme.indexOf(END, endAt + 1) !== -1
) {
  fail(`docs/ADR/README.md must contain exactly one "${START}" followed by exactly one "${END}".`);
}

const records = readRecords();
const table = renderTable(records);
const next =
  readme.slice(0, startAt + START.length) + '\n\n' + table + '\n\n' + readme.slice(endAt);

if (check) {
  if (next === readme) {
    console.log(`adr-index:check OK — ${records.length} record(s) indexed.`);
    process.exit(0);
  }
  const current = rowsOf(readme.slice(startAt + START.length, endAt));
  const expected = rowsOf(table);
  const missing = expected.filter((r) => !current.includes(r));
  const extra = current.filter((r) => !expected.includes(r));
  const lines = ['adr-index:check failed — docs/ADR/README.md does not match the records.', ''];
  for (const r of missing) lines.push(`  expected, not in README:  ${r}`);
  for (const r of extra) lines.push(`  in README, not expected:  ${r}`);
  if (!missing.length && !extra.length) {
    lines.push(
      '  rows match, but the generated region differs (header, spacing, order or blank lines).',
    );
  }
  lines.push(
    '',
    'The table is generated. Run `pnpm adr-index` and commit the result; never edit it by hand.',
  );
  console.error(lines.join('\n'));
  process.exit(1);
}

if (next === readme && raw === readme) {
  console.log(`adr-index — already current (${records.length} record(s)).`);
} else {
  writeFileSync(README, next);
  console.log(`adr-index — wrote ${records.length} record(s) into docs/ADR/README.md.`);
}
