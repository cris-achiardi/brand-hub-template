// Tests for knowledge/taxonomy.schema.json and scripts/taxonomy-check.mjs.
// Run: pnpm taxonomy:test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TAXONOMY_MD,
  TAXONOMY_SCHEMA,
  check,
  compileSchema,
  examplesFromMarkdown,
} from './taxonomy-check.mjs';

const md = readFileSync(TAXONOMY_MD, 'utf8');
const schema = JSON.parse(readFileSync(TAXONOMY_SCHEMA, 'utf8'));
const validate = compileSchema(schema);

const base = {
  id: 'brand-voice-and-tone',
  title: 'Voice and tone',
  description: 'How the brand sounds, and how its tone shifts by situation.',
  type: 'voice',
  scope: 'org-wide',
  status: 'final',
  audience: ['everyone'],
  channel: ['all'],
  load_when: "Writing any content in the brand's voice",
  tags: ['voice', 'writing-craft', 'messaging'],
  evidence: 'decided',
  last_updated: '2026-10-22',
};

function errorsFor(header) {
  return validate(header) ? [] : validate.errors;
}

test('positive control: the minimal valid header passes', () => {
  assert.deepEqual(errorsFor(base), []);
});

test('the real taxonomy.md and schema agree, and all examples validate', () => {
  assert.deepEqual(check(md, schema), []);
  assert.equal(examplesFromMarkdown(md).length, 6);
});

test('scope/project: exactly one of the two', () => {
  const { scope, ...neither } = base;
  assert.notDeepEqual(errorsFor(neither), [], 'neither scope nor project must fail');
  assert.notDeepEqual(errorsFor({ ...base, project: 'example-project' }), [], 'both must fail');
  assert.deepEqual(
    errorsFor({ ...neither, project: 'example-project' }),
    [],
    'project alone passes',
  );
  assert.notDeepEqual(errorsFor({ ...neither, project: 'brand' }), [], 'unknown project fails');
  assert.notDeepEqual(errorsFor({ ...base, scope: 'brand' }), [], 'unknown scope fails');
});

const rejected = {
  'unknown type': { type: 'audience' },
  'status WIP in capitals': { status: 'WIP' },
  'status reference (dropped)': { status: 'reference' },
  'channel all mixed with another': { channel: ['all', 'social'] },
  'unknown channel': { channel: ['podcast'] },
  'empty channel': { channel: [] },
  'duplicate channel': { channel: ['email', 'email'] },
  'unknown audience': { audience: ['partners'] },
  'two tags': { tags: ['voice', 'naming'] },
  'seven tags': {
    tags: ['voice', 'positioning', 'audience', 'messaging', 'writing-craft', 'naming', 'product'],
  },
  'tag outside the seed list': { tags: ['brand-story', 'voice', 'naming'] },
  'duplicate tag': { tags: ['voice', 'voice', 'naming'] },
  'id not kebab-case': { id: 'Brand_Voice' },
  'related id not kebab-case': { related: ['brand voice'] },
  'impossible month': { last_updated: '2026-13-01' },
  'date with time': { last_updated: '2026-10-22T10:00:00Z' },
  'confirmed not a date': { confirmed: 'yes' },
  'unknown evidence': { evidence: 'guessed' },
  'empty title': { title: '' },
  'misspelt field': { tag: ['voice'] },
};

for (const [name, patch] of Object.entries(rejected)) {
  test(`rejects: ${name}`, () => {
    assert.notDeepEqual(errorsFor({ ...base, ...patch }), []);
  });
}

for (const field of schema.required) {
  test(`rejects: missing required field ${field}`, () => {
    const { [field]: _, ...header } = base;
    assert.notDeepEqual(errorsFor(header), []);
  });
}

test('accepts: confirmed left empty, optional fields present', () => {
  const header = {
    ...base,
    confirmed: null,
    related: ['brand-principles'],
    source: 'brand guidelines, section 2',
    note: 'Anything easy to misread.',
  };
  assert.deepEqual(errorsFor(header), []);
});

test('drift: a value only in taxonomy.md is reported', () => {
  const drifted = md.replace(
    '| `reference`    |',
    '| `manuscript` | Long-form text |\n| `reference`    |',
  );
  assert.notEqual(drifted, md, 'fixture must actually change the markdown');
  assert.ok(
    check(drifted, schema).some((p) =>
      p.includes('type: in taxonomy.md but not in schema: manuscript'),
    ),
  );
});

test('drift: a value only in the schema is reported', () => {
  const s = structuredClone(schema);
  s.properties.channel.items.enum.push('podcast');
  assert.ok(
    check(md, s).some((p) => p.includes('channel: in schema but not in taxonomy.md: podcast')),
  );
});

test('drift: a tag only in the schema is reported', () => {
  const s = structuredClone(schema);
  s.properties.tags.items.enum.push('brand-story');
  assert.ok(
    check(md, s).some((p) => p.includes('tags: in schema but not in taxonomy.md: brand-story')),
  );
});

test('an invalid example header is reported with its path', () => {
  const broken = md.replace(
    'status: wip\naudience: [everyone]\nchannel: [all]\nload_when: Writing or reviewing',
    'status: WIP\naudience: [everyone]\nchannel: [all]\nload_when: Writing or reviewing',
  );
  assert.notEqual(broken, md, 'fixture must actually change the markdown');
  assert.ok(
    check(broken, schema).some((p) =>
      p.startsWith('example knowledge/brand/principles.md: /status'),
    ),
  );
});

test('a type with no example header is reported', () => {
  const s = structuredClone(schema);
  s.properties.type.enum.push('manuscript');
  const withRow = md.replace(
    '| `reference`    |',
    '| `manuscript` | Long-form text |\n| `reference`    |',
  );
  assert.ok(check(withRow, s).includes('no example header for type: manuscript'));
});

// Dates are real calendar dates, leap years included.
const badDates = [
  '2026-02-31',
  '2026-04-31',
  '2026-06-31',
  '2026-09-31',
  '2026-11-31',
  '2026-02-30',
  '2025-02-29',
  '2026-02-29',
  '1900-02-29',
  '2100-02-29',
  '2026-00-10',
  '2026-01-00',
  '2026-01-32',
];
const goodDates = [
  '2024-02-29',
  '2000-02-29',
  '2400-02-29',
  '2026-11-24',
  '2026-02-28',
  '2026-01-31',
  '2026-04-30',
  '2026-12-31',
];

for (const d of badDates) {
  test(`rejects nonexistent date ${d} in last_updated and confirmed`, () => {
    assert.notDeepEqual(errorsFor({ ...base, last_updated: d }), [], 'last_updated');
    assert.notDeepEqual(errorsFor({ ...base, confirmed: d }), [], 'confirmed');
  });
}

for (const d of goodDates) {
  test(`accepts real date ${d} in last_updated and confirmed`, () => {
    assert.deepEqual(errorsFor({ ...base, last_updated: d }), [], 'last_updated');
    assert.deepEqual(errorsFor({ ...base, confirmed: d }), [], 'confirmed');
  });
}
