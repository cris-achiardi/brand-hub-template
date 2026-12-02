// Tests for the knowledge map generator (renderMap) and its CLI (map-cli.ts).
// Everything runs on example entries built here or written to a temp folder; the real knowledge/
// content is never read.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Frontmatter } from './frontmatter.ts';
import { MAP_FILE, main, type CliIo } from './map-cli.ts';
import { renderMap } from './map.ts';
import { DEFAULT_ROOT, type Entry } from './reader.ts';

type Overrides = Partial<FrontmatterInput> & { path?: string; sections?: string[] };
type FrontmatterInput = Omit<Frontmatter, 'scope' | 'project'>;

/** An example entry. `id` decides the default path: `brand-x` → `brand/x.md`. */
function entry(id: string, over: Overrides = {}): Entry {
  const folder = over.path?.split('/')[0] ?? id.split('-')[0] ?? 'brand';
  const path = over.path ?? `${folder}/${id.slice(folder.length + 1)}.md`;
  const frontmatter = {
    id,
    title: over.title ?? `Title of ${id}`,
    description: over.description ?? `What ${id} holds.`,
    type: 'principle',
    scope: 'org-wide',
    status: 'final',
    audience: ['everyone'],
    channel: over.channel ?? ['all'],
    load_when: over.load_when ?? 'any content',
    tags: ['voice', 'messaging', 'positioning'],
    evidence: 'decided',
    last_updated: over.last_updated ?? '2026-01-01',
  } as Frontmatter;
  return { id, path, frontmatter, body: '', sections: over.sections ?? ['First section'] };
}

/** The lines of `## Files` (up to the signal table), without blank lines. */
function filesPart(map: string): string[] {
  const start = map.indexOf('## Files\n');
  const end = map.indexOf('## Signal → load these files');
  return map
    .slice(start, end)
    .split('\n')
    .filter((l) => l !== '')
    .slice(1);
}

/** The data rows of the signal table. */
function signalRows(map: string): string[] {
  const table = map.slice(map.indexOf('| Signal | Load these files |'));
  return table.trimEnd().split('\n').slice(2);
}

const headings = (map: string) => filesPart(map).filter((l) => l.startsWith('### '));

describe('renderMap', () => {
  test('an empty folder gives a valid map with "No files yet." and only the table header', () => {
    const map = renderMap([]);
    assert.deepEqual(filesPart(map), ['No files yet.']);
    assert.match(map, /^# Knowledge map\n\n.+\n\nLast generated: —\n/);
    assert.ok(map.includes('\n## How to use this map\n'));
    assert.ok(map.endsWith('| Signal | Load these files |\n| --- | --- |\n'));
    assert.deepEqual(signalRows(map), []);
  });

  test('sections appear in the README order: title, how to use, files, signal table', () => {
    const map = renderMap([entry('brand-a')]);
    const order = [
      '# Knowledge map',
      'Last generated:',
      '## How to use this map',
      '## Files',
      '## Signal → load these files',
    ];
    const positions = order.map((s) => map.indexOf(s));
    assert.ok(
      positions.every((p) => p >= 0),
      `missing one of ${order.join(', ')}`,
    );
    assert.deepEqual(
      [...positions].sort((a, b) => a - b),
      positions,
    );
  });

  test('the any-content baseline comes first, then conditions alphabetically', () => {
    const map = renderMap([
      entry('brand-zeta', { load_when: 'Writing a social post' }),
      entry('brand-alpha', { load_when: 'Checking a draft' }),
      entry('brand-base', { load_when: 'any content' }),
      entry('brand-mid', { load_when: 'Planning a launch' }),
    ]);
    assert.deepEqual(headings(map), [
      '### Load for any content',
      '### Load when checking a draft',
      '### Load when planning a launch',
      '### Load when writing a social post',
    ]);
  });

  test('case and whitespace variants of a condition merge into one group, first spelling wins', () => {
    const map = renderMap([
      entry('brand-b', { load_when: '  writing a social post' }),
      entry('brand-a', { load_when: 'Writing a Social Post  ' }),
      entry('brand-c', { load_when: 'WRITING A SOCIAL POST' }),
      entry('brand-d', { load_when: ' Any Content ' }),
      entry('brand-e', { load_when: 'any content' }),
    ]);
    assert.deepEqual(headings(map), [
      '### Load for any content',
      // brand-a is first in the group's order, so its spelling is the heading.
      '### Load when writing a Social Post',
    ]);
    assert.deepEqual(signalRows(map), [
      '| Any content | brand-d + brand-e |',
      '| Writing a Social Post | + brand-a + brand-b + brand-c |',
    ]);
  });

  test('inside a group: brand first, then other folders A→Z, then id', () => {
    const map = renderMap([
      entry('zines-a', { path: 'zines/a.md' }),
      entry('example-project-b', { path: 'example-project/b.md' }),
      entry('archive-b', { path: 'archive/b.md' }),
      entry('brand-b'),
      entry('example-project-a', { path: 'example-project/a.md' }),
      entry('brand-a'),
    ]);
    const ids = filesPart(map)
      .filter((l) => l.startsWith('- ['))
      .map((l) => /\]\(([^)]+)\)/.exec(l)?.[1]);
    assert.deepEqual(ids, [
      'brand/a.md',
      'brand/b.md',
      'archive/b.md',
      'example-project/a.md',
      'example-project/b.md',
      'zines/a.md',
    ]);
  });

  test('an entry is a relative link with its description, then its ## sections nested', () => {
    const map = renderMap([
      entry('brand-voice-and-tone', {
        title: 'Voice and tone',
        description: 'How the brand sounds.',
        sections: ['The four quadrants', 'Words the brand avoids'],
      }),
    ]);
    assert.deepEqual(filesPart(map), [
      '### Load for any content',
      '- [Voice and tone](brand/voice-and-tone.md) · How the brand sounds.',
      '  - The four quadrants',
      '  - Words the brand avoids',
    ]);
  });

  test('an entry with no sections still appears', () => {
    const map = renderMap([entry('brand-empty', { sections: [] }), entry('brand-full')]);
    assert.deepEqual(filesPart(map), [
      '### Load for any content',
      '- [Title of brand-empty](brand/empty.md) · What brand-empty holds.',
      '- [Title of brand-full](brand/full.md) · What brand-full holds.',
      '  - First section',
    ]);
  });

  test('signal table: baseline row, one + row per condition, one row per channel in taxonomy order', () => {
    const map = renderMap([
      entry('brand-principles'),
      entry('brand-voice-and-tone'),
      entry('brand-positioning', {
        load_when: 'Explaining what the brand does',
        channel: ['sales', 'social'],
      }),
      entry('brand-anti-patterns', { load_when: 'Checking a draft', channel: ['social'] }),
      entry('example-project-guidelines', {
        path: 'example-project/guidelines.md',
        load_when: 'Checking a draft',
        channel: ['website', 'newsletter'],
      }),
    ]);
    assert.deepEqual(signalRows(map), [
      '| Any content | brand-principles + brand-voice-and-tone |',
      '| Checking a draft | + brand-anti-patterns + example-project-guidelines |',
      '| Explaining what the brand does | + brand-positioning |',
      '| Social content | + brand-anti-patterns + brand-positioning (channel: social) |',
      '| Newsletter content | + example-project-guidelines (channel: newsletter) |',
      '| Website content | + example-project-guidelines (channel: website) |',
      '| Sales content | + brand-positioning (channel: sales) |',
    ]);
  });

  test('[all] entries get no channel row, and there is no baseline row without baseline entries', () => {
    const map = renderMap([
      entry('brand-a', { load_when: 'Checking a draft', channel: ['all'] }),
      entry('brand-b', { load_when: 'Checking a draft', channel: ['all'] }),
    ]);
    assert.deepEqual(signalRows(map), ['| Checking a draft | + brand-a + brand-b |']);
  });

  test('How to use names the Any content row, never a row position, so a map without a baseline does not make a conditional file always-load', () => {
    const howTo = (map: string) =>
      map.slice(map.indexOf('## How to use this map'), map.indexOf('## Files'));
    const noBaseline = renderMap([entry('brand-review', { load_when: 'Checking a draft' })]);
    assert.deepEqual(signalRows(noBaseline), ['| Checking a draft | + brand-review |']);
    for (const map of [noBaseline, renderMap([entry('brand-a')]), renderMap([])]) {
      assert.doesNotMatch(howTo(map), /first row/i);
      assert.match(
        howTo(map),
        /If the table has an `Any content` row, its files apply to every task/,
      );
    }
  });

  test('Last generated is the latest last_updated, not the clock', () => {
    const map = renderMap([
      entry('brand-a', { last_updated: '2026-03-09' }),
      entry('brand-b', { last_updated: '2026-10-22' }),
      entry('brand-c', { last_updated: '2025-12-31' }),
    ]);
    assert.match(map, /\nLast generated: 2026-10-22\n/);
  });

  test('determinism: two renders are byte-equal, whatever the input order', () => {
    const entries = [
      entry('brand-a', { load_when: 'Checking a draft', channel: ['social'] }),
      entry('other-x', { last_updated: '2026-05-05' }),
      entry('brand-b'),
      entry('example-project-c', { path: 'example-project/c.md', load_when: 'checking a draft' }),
    ];
    const first = renderMap(entries);
    assert.equal(renderMap(entries), first);
    assert.equal(renderMap([...entries].reverse()), first);
  });

  test('a title, description or condition cannot break its list item or table row', () => {
    const map = renderMap([
      entry('brand-a', {
        title: 'Do [this]',
        description: 'Line one\nline two',
        load_when: 'Writing A | B copy',
      }),
    ]);
    assert.ok(map.includes('- [Do \\[this\\]](brand/a.md) · Line one line two\n'));
    assert.deepEqual(signalRows(map), ['| Writing A \\| B copy | + brand-a |']);
  });
});

// ---- CLI: write and --check on a temp knowledge folder --------------------------------------

const SCHEMA = join(DEFAULT_ROOT, 'taxonomy.schema.json');
const temps: string[] = [];
after(async () => {
  await Promise.all(temps.map((d) => rm(d, { recursive: true, force: true })));
});

/** A temp knowledge root holding the real schema and one example entry. */
async function exampleRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'knowledge-map-'));
  temps.push(root);
  await copyFile(SCHEMA, join(root, 'taxonomy.schema.json'));
  await mkdir(join(root, 'brand'));
  await writeFile(
    join(root, 'brand', 'principles.md'),
    [
      '---',
      'id: brand-principles',
      'title: Principles',
      'description: What the brand believes.',
      'type: principle',
      'scope: org-wide',
      'status: final',
      'audience: [everyone]',
      'channel: [all]',
      'load_when: any content',
      'tags: [voice, messaging, positioning]',
      'evidence: decided',
      'last_updated: 2026-10-22',
      '---',
      '',
      '## Shared judgment',
      '',
      'Text.',
      '',
    ].join('\n'),
  );
  return root;
}

function capture(): CliIo & { lines: string[] } {
  const lines: string[] = [];
  return { lines, out: (l) => lines.push(l), err: (l) => lines.push(l) };
}

describe('map CLI', () => {
  test('writes the map, then --check exits 0 on the fresh file', async () => {
    const root = await exampleRoot();
    assert.equal(await main(['--root', root], capture()), 0);
    const written = await readFile(join(root, MAP_FILE), 'utf8');
    assert.ok(written.includes('- [Principles](brand/principles.md) · What the brand believes'));
    const io = capture();
    assert.equal(await main(['--check', '--root', root], io), 0);
  });

  test('--check exits 1 on a missing map, with the hint', async () => {
    const root = await exampleRoot();
    const io = capture();
    assert.equal(await main(['--check', '--root', root], io), 1);
    assert.match(io.lines.join('\n'), /missing.*run pnpm knowledge:map/);
  });

  test('--check exits 1 on a stale map, with a diff summary and the hint', async () => {
    const root = await exampleRoot();
    await main(['--root', root], capture());
    const file = join(root, MAP_FILE);
    await writeFile(file, (await readFile(file, 'utf8')).replace('Shared judgment', 'Old heading'));
    const io = capture();
    assert.equal(await main(['--check', '--root', root], io), 1);
    const text = io.lines.join('\n');
    assert.match(text, /out of date \(1 line\(s\) differ\)/);
    assert.ok(text.includes('committed "  - Old heading", expected "  - Shared judgment"'));
    assert.match(text, /run pnpm knowledge:map/);
  });

  test('--check accepts a CRLF checkout of a fresh map', async () => {
    const root = await exampleRoot();
    await main(['--root', root], capture());
    const file = join(root, MAP_FILE);
    await writeFile(file, (await readFile(file, 'utf8')).replace(/\n/g, '\r\n'));
    assert.equal(await main(['--check', '--root', root], capture()), 0);
  });

  test('the real process exits 1 on a stale map and 0 on a fresh one', async () => {
    const root = await exampleRoot();
    const cli = join(dirname(fileURLToPath(import.meta.url)), 'map-cli.ts');
    const run = () =>
      spawnSync(process.execPath, [cli, '--check', '--root', root], { encoding: 'utf8' });
    assert.equal(run().status, 1);
    await main(['--root', root], capture());
    assert.equal(run().status, 0);
  });
});
