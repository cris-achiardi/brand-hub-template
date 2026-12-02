// Scenario tests for scripts/adr-index.mjs. Run: pnpm adr-index:test
//
// Each test copies the script and docs/ADR into a fresh temp dir (the script finds the repo root
// from its own location), applies one mutation, runs the script as a child process, and asserts the
// exit code and that the output is the generator's own message (so a crash can't pass a "fails"
// case).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const R = 'docs/ADR/README.md';
const F = 'docs/ADR/0002-private-customer-and-client-material-never-enters-the-repo.md';
const STATUS = '- **Status:** Proposed';
const FENCE = '```';

/** A temp copy of the script and docs/ADR. Removed after the test. */
function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'adr-'));
  cpSync(join(REPO, 'scripts', 'adr-index.mjs'), join(dir, 'scripts', 'adr-index.mjs'));
  cpSync(join(REPO, 'docs', 'ADR'), join(dir, 'docs', 'ADR'), { recursive: true });
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = (rel) => join(dir, rel);
  return {
    read: (rel) => readFileSync(path(rel), 'utf8'),
    write: (rel, text) => writeFileSync(path(rel), text),
    edit(rel, fn) {
      this.write(rel, fn(this.read(rel)));
    },
    copy: (from, to) => cpSync(path(from), path(to)),
    remove: (rel) => unlinkSync(path(rel)),
    run(...args) {
      const r = spawnSync(process.execPath, ['scripts/adr-index.mjs', ...args], {
        cwd: dir,
        encoding: 'utf8',
      });
      return { code: r.status, out: `${r.stdout}${r.stderr}` };
    },
  };
}

/** Run the script and assert the exit code and that the message is the generator's own. */
function expectExit(box, want, ...args) {
  const { code, out } = box.run(...args);
  assert.equal(code, want, `exit ${code}, wanted ${want}:\n${out}`);
  assert.match(out, /^adr-index/m, `output is not the generator's message:\n${out}`);
  return out;
}

/** The generated index row for ADR 0002. */
function row0002(box) {
  return box
    .read(R)
    .split('\n')
    .find((l) => l.startsWith('| [0002]'));
}

const lines = (text, fn) => text.split('\n').map(fn).join('\n');
const dropStatus = (text) =>
  text
    .split('\n')
    .filter((l) => !l.startsWith('- **Status:**'))
    .join('\n');
const dropFirstLine = (text) => text.slice(text.indexOf('\n') + 1);
const setH1 = (h1) => (text) => `${h1}\n${dropFirstLine(text)}`;

// ---- core scenarios -----------------------------------------------------------------------------

test('clean tree passes (positive control)', (t) => {
  expectExit(sandbox(t), 0, '--check');
});

test('manual table edit fails', (t) => {
  const box = sandbox(t);
  box.edit(R, (s) => lines(s, (l) => l.replace(/\| Proposed \|$/, '| Accepted |')));
  expectExit(box, 1, '--check');
});

test('manual padding-only edit fails', (t) => {
  const box = sandbox(t);
  box.edit(R, (s) => s.replace('| # | Title | Status |', '| #  | Title | Status |'));
  expectExit(box, 1, '--check');
});

test('status change without regen fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, '- **Status:** Accepted'));
  expectExit(box, 1, '--check');
});

test('title change without regen fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace('never enters', 'does not enter'));
  expectExit(box, 1, '--check');
});

test('new record without regen fails', (t) => {
  const box = sandbox(t);
  box.copy(F, 'docs/ADR/0099-new.md');
  expectExit(box, 1, '--check');
});

test('deleted record without regen fails', (t) => {
  const box = sandbox(t);
  box.remove(F);
  expectExit(box, 1, '--check');
});

test('missing H1 fails', (t) => {
  const box = sandbox(t);
  box.edit(F, dropFirstLine);
  expectExit(box, 1, '--check');
});

test('missing Status fails', (t) => {
  const box = sandbox(t);
  box.edit(F, dropStatus);
  expectExit(box, 1, '--check');
});

test('empty Status fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, '- **Status:**'));
  expectExit(box, 1, '--check');
});

test('duplicate number fails', (t) => {
  const box = sandbox(t);
  box.copy(F, 'docs/ADR/0002-duplicate.md');
  expectExit(box, 1, '--check');
});

test('Status only in a fenced example fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => `${dropStatus(s)}\n${FENCE}markdown\n${STATUS}\n${FENCE}\n`);
  expectExit(box, 1, '--check');
});

test('H1 only in a fenced example fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => `${dropFirstLine(s)}\n~~~~\n# Example\n~~~~\n`);
  expectExit(box, 1, '--check');
});

test('Status only in an HTML comment fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, `<!-- ${STATUS} -->`));
  expectExit(box, 1, '--check');
});

test('fenced example after the header is ignored (control)', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => `${s}\n${FENCE}\n# Other\n- **Status:** Accepted\n${FENCE}\n`);
  expectExit(box, 0, '--check');
});

test('fence opener inside an HTML comment before the Status is inert', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(`${STATUS}\n`, `<!--\n${FENCE}markdown\n-->\n${STATUS}\n`));
  expectExit(box, 0);
  expectExit(box, 0, '--check');
});

test('comment opener inside a fence is inert (guard)', (t) => {
  const box = sandbox(t);
  box.edit(
    F,
    (s) =>
      `${s}\n${FENCE}html\n<!-- an example comment, never closed in this block\n${FENCE}\n\nTrailing prose.\n`,
  );
  expectExit(box, 0, '--check');
});

test('missing end marker fails', (t) => {
  const box = sandbox(t);
  box.edit(R, (s) => s.replace('<!-- adr-index:end -->', ''));
  expectExit(box, 1, '--check');
});

test('template is not indexed (control)', (t) => {
  const box = sandbox(t);
  expectExit(box, 0, '--check');
  assert.doesNotMatch(box.read(R), /^\| \[0000\]/m);
});

test('status change + regen passes (control)', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, '- **Status:** Accepted'));
  expectExit(box, 0);
  expectExit(box, 0, '--check');
});

test('CRLF checkout passes (control)', (t) => {
  const box = sandbox(t);
  box.edit(R, (s) => s.replace(/\n/g, '\r\n'));
  box.edit(F, (s) => s.replace(/\n/g, '\r\n'));
  expectExit(box, 0, '--check');
});

test('generate mode refuses a duplicate number', (t) => {
  const box = sandbox(t);
  box.copy(F, 'docs/ADR/0001-dup.md');
  assert.match(expectExit(box, 1), /^adr-index failed/m);
});

test('generate mode refuses a fenced-only Status', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => `${dropStatus(s)}\n${FENCE}markdown\n${STATUS}\n${FENCE}\n`);
  assert.match(expectExit(box, 1), /^adr-index failed/m);
});

test('generate mode refuses a fenced-only H1', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => `${dropFirstLine(s)}\n~~~~\n# Example\n~~~~\n`);
  assert.match(expectExit(box, 1), /^adr-index failed/m);
});

// ---- `<!--` that is not at the start of a line is not a comment ---------------------

test('repro: `<!--` in a code span in the H1 does not hide the Status', (t) => {
  const box = sandbox(t);
  box.edit(F, setH1('# ADR 0002 — Use `<!--` to start a generated-region marker'));
  expectExit(box, 0);
  expectExit(box, 0, '--check');
  assert.equal(
    row0002(box).split(' | ').slice(1).join(' | '),
    'Use `<!--` to start a generated-region marker | Proposed |',
  );
});

test('an escaped \\<!-- in the H1 does not hide the Status', (t) => {
  const box = sandbox(t);
  box.edit(F, setH1('# ADR 0002 — Escape \\<!-- in prose'));
  expectExit(box, 0);
  expectExit(box, 0, '--check');
  assert.match(row0002(box), /\| Escape \\<!-- in prose \| Proposed \|$/);
});

test('`<!--` in a double-backtick code span in the H1 does not hide the Status', (t) => {
  const box = sandbox(t);
  box.edit(F, setH1('# ADR 0002 — Write ``<!--`` literally'));
  expectExit(box, 0);
  expectExit(box, 0, '--check');
  assert.match(row0002(box), /\| Write ``<!--`` literally \| Proposed \|$/);
});

test('control: a real comment block before the header is still ignored', (t) => {
  // Passes on base by design: line-start comments were already stripped.
  const box = sandbox(t);
  box.edit(
    F,
    (s) => `<!--\n# Fake heading\n- **Status:** Accepted\n-->\n  <!-- one-line, indented -->\n${s}`,
  );
  expectExit(box, 0, '--check');
});

test('guard: an inline comment on the Status line does not leak into the value', (t) => {
  // Passes on base by design: base stripped every comment. Guards the line-start rule, which
  // leaves inline comments in the text, from putting `<!-- ... -->` into the index.
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, `${STATUS} <!-- revisit after the first release -->`));
  expectExit(box, 0, '--check');
  assert.match(row0002(box), /\| Proposed \|$/);
});

test('guard: an unclosed inline comment on the Status line does not leak into the value', (t) => {
  // Passes on base by design (same reason as above).
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, `${STATUS} <!-- revisit\n  after the first release -->`));
  expectExit(box, 0, '--check');
  assert.match(row0002(box), /\| Proposed \|$/);
});

test('guard: a Status that is only an inline comment is empty and fails', (t) => {
  const box = sandbox(t);
  box.edit(F, (s) => s.replace(STATUS, '- **Status:** <!-- Proposed -->'));
  // Generate mode, so only the record check (not README drift) can produce the exit 1.
  assert.match(expectExit(box, 1), /0002-.*: no "- \*\*Status:\*\* <value>" line/);
});
