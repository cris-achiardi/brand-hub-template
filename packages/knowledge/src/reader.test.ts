import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KnowledgeError, loadKnowledge, type Query } from './reader.ts';
import { emptyRoot, fixtureRoot } from './test-helpers.ts';

const valid = await loadKnowledge({ root: await fixtureRoot('valid') });
const ids = (q: Query) => valid.filter(q).map((e) => e.id);

/** Assert loading `root` rejects with a KnowledgeError, and return it. */
async function rejection(root: string): Promise<KnowledgeError> {
  let caught: unknown;
  await assert.rejects(
    loadKnowledge({ root }).catch((err: unknown) => {
      caught = err;
      throw err;
    }),
  );
  assert.ok(caught instanceof KnowledgeError, `expected a KnowledgeError, got ${String(caught)}`);
  return caught;
}

test('list: every entry in the scope folders, nested ones included, sorted by id', () => {
  assert.deepEqual(
    valid.list().map((e) => e.id),
    [
      'brand-anti-patterns',
      'brand-voice-and-tone',
      'example-project-arrival',
      'example-project-guidelines',
    ],
  );
});

test('list: returns a copy, so callers cannot reorder the loaded entries', () => {
  valid.list().reverse();
  assert.equal(valid.list()[0]?.id, 'brand-anti-patterns');
});

test('root-level README.md, taxonomy.md and knowledge-map.md are not entries', () => {
  // They have no header, so reading any of them as an entry would make loadKnowledge reject.
  assert.ok(valid.list().every((e) => e.path.includes('/')));
});

test('get: by id, with the parsed header, body, POSIX path and sections', () => {
  const entry = valid.get('example-project-arrival');
  assert.ok(entry);
  assert.equal(entry.path, 'example-project/nested/launch.md');
  assert.equal(entry.frontmatter.type, 'product');
  assert.equal(entry.frontmatter.project, 'example-project');
  assert.equal(entry.frontmatter.last_updated, '2026-11-24');
  assert.deepEqual(entry.sections, ['Arrival', 'Check-in']);
  assert.ok(entry.body.startsWith('\n## Arrival'));
  assert.ok(!entry.body.includes('load_when'));
});

test('get: unknown id is undefined', () => {
  assert.equal(valid.get('brand-nope'), undefined);
});

test('sections: `##` inside ``` and ~~~ fences is ignored; closing #s are stripped', () => {
  assert.deepEqual(valid.get('brand-voice-and-tone')?.sections, [
    'The matrix',
    'When to use each quadrant',
    'Examples',
  ]);
  assert.deepEqual(valid.get('example-project-guidelines')?.sections, []);
});

test('filter: type', () => {
  assert.deepEqual(ids({ type: 'voice' }), ['brand-voice-and-tone']);
  assert.deepEqual(ids({ type: 'reference' }), []);
});

test('filter: status', () => {
  assert.deepEqual(ids({ status: 'final' }), ['brand-voice-and-tone', 'example-project-arrival']);
  assert.deepEqual(ids({ status: 'wip' }), ['brand-anti-patterns']);
});

test('filter: scope and project', () => {
  assert.deepEqual(ids({ scope: 'org-wide' }), ['brand-anti-patterns', 'brand-voice-and-tone']);
  assert.deepEqual(ids({ project: 'example-project' }), [
    'example-project-arrival',
    'example-project-guidelines',
  ]);
});

test('filter: tag matches when tags include it', () => {
  assert.deepEqual(ids({ tag: 'writing-craft' }), ['brand-anti-patterns', 'brand-voice-and-tone']);
  assert.deepEqual(ids({ tag: 'product' }), ['example-project-arrival']);
});

test('filter: channel matches entries that list it, and every entry with [all]', () => {
  assert.deepEqual(ids({ channel: 'social' }), ['brand-anti-patterns', 'brand-voice-and-tone']);
  assert.deepEqual(ids({ channel: 'sales' }), ['brand-voice-and-tone', 'example-project-arrival']);
  assert.deepEqual(ids({ channel: 'email' }), ['brand-voice-and-tone']);
});

test('filter: keys are ANDed; an empty query matches everything', () => {
  assert.deepEqual(ids({ channel: 'website', status: 'final' }), [
    'brand-voice-and-tone',
    'example-project-arrival',
  ]);
  assert.deepEqual(ids({ channel: 'website', status: 'final', type: 'product' }), [
    'example-project-arrival',
  ]);
  assert.deepEqual(ids({ tag: 'writing-craft', scope: 'org-wide', status: 'draft' }), []);
  assert.equal(valid.filter({}).length, valid.list().length);
});

test('empty root: an empty Knowledge, no error', async () => {
  const k = await loadKnowledge({ root: await emptyRoot() });
  assert.deepEqual(k.list(), []);
  assert.deepEqual(k.filter({ type: 'voice' }), []);
  assert.equal(k.get('anything'), undefined);
});

test('empty root without a schema file is still empty, not an error', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'knowledge-bare-'));
  try {
    assert.deepEqual((await loadKnowledge({ root: dir })).list(), []);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('default root: the repo knowledge/ folder loads without error', async () => {
  const k = await loadKnowledge();
  assert.ok(Array.isArray(k.list()));
});

test('invalid header: rejects naming the file and every failing field', async () => {
  const err = await rejection(await fixtureRoot('invalid-header'));
  assert.equal(err.path, 'brand/bad-values.md');
  assert.deepEqual([...err.fields].sort(), ['tags', 'type']);
  assert.match(err.message, /^brand\/bad-values\.md: invalid header: /);
  assert.match(err.message, /\btype must be equal to one of the allowed values/);
  assert.match(err.message, /\btags must NOT have fewer than 3 items/);
});

test('invalid header: neither scope nor project names both fields', async () => {
  const err = await rejection(await fixtureRoot('no-scope'));
  assert.equal(err.path, 'brand/neither.md');
  assert.ok(err.fields.includes('scope'), err.message);
  assert.ok(err.fields.includes('project'), err.message);
});

test('missing header: rejects naming the file', async () => {
  const err = await rejection(await fixtureRoot('missing-header'));
  assert.equal(err.path, 'brand/no-header.md');
  assert.match(err.message, /^brand\/no-header\.md: missing header/);
});

test('unparseable header: rejects naming the file', async () => {
  const err = await rejection(await fixtureRoot('unparseable-header'));
  assert.equal(err.path, 'brand/broken-yaml.md');
  assert.match(err.message, /^brand\/broken-yaml\.md: unparseable header/);
});

test('duplicate ids: rejects naming both files', async () => {
  const err = await rejection(await fixtureRoot('duplicate-ids'));
  assert.deepEqual(err.fields, ['id']);
  assert.match(err.message, /duplicate id "brand-shared"/);
  assert.ok(err.message.includes('brand/one.md'), err.message);
  assert.ok(err.message.includes('other/two.md'), err.message);
});

test('header that is not a mapping of fields: rejects as unparseable, naming the file', async () => {
  const err = await rejection(await fixtureRoot('scalar-header'));
  assert.equal(err.path, 'brand/scalar.md');
  assert.match(err.message, /^brand\/scalar\.md: unparseable header: expected a YAML mapping/);
});
