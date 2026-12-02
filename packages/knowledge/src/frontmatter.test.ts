// Drift guard: the hand-written Frontmatter type must match knowledge/taxonomy.schema.json.
// These pass on a correct tree by design; they fail when someone edits one side only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AUDIENCES,
  CHANNELS,
  ENTRY_TYPES,
  EVIDENCE,
  FRONTMATTER_KEYS,
  PROJECTS,
  SCOPES,
  STATUSES,
  TAGS,
} from './frontmatter.ts';
import { SCHEMA_PATH } from './test-helpers.ts';

interface Schema {
  properties: Record<string, { enum?: string[]; items?: { enum?: string[] } }>;
}
const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8')) as Schema;
const p = schema.properties;
const sorted = (xs: readonly string[] | undefined) => [...(xs ?? [])].sort();

const unions: [string, readonly string[], string[] | undefined][] = [
  ['type', ENTRY_TYPES, p.type?.enum],
  ['scope', SCOPES, p.scope?.enum],
  ['project', PROJECTS, p.project?.enum],
  ['status', STATUSES, p.status?.enum],
  ['audience', AUDIENCES, p.audience?.items?.enum],
  ['channel', CHANNELS, p.channel?.items?.enum],
  ['evidence', EVIDENCE, p.evidence?.enum],
  ['tags', TAGS, p.tags?.items?.enum],
];

for (const [field, ours, theirs] of unions) {
  test(`drift: the ${field} union equals the schema enum`, () => {
    assert.ok(theirs, `schema has no enum for ${field}`);
    assert.deepEqual(sorted(ours), sorted(theirs));
  });
}

test('drift: Frontmatter keys equal the schema properties', () => {
  assert.deepEqual(sorted(FRONTMATTER_KEYS), sorted(Object.keys(p)));
});
