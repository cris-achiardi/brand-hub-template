// Test-only helpers (excluded from the build). Fixture roots hold entries only; each test gets a
// temporary copy with the real knowledge/taxonomy.schema.json added, so the fixtures are always
// validated against the schema the repo ships, never a stale copy.

import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after } from 'node:test';
import { DEFAULT_ROOT } from './reader.ts';

export const FIXTURES = fileURLToPath(new URL('../test/fixtures/', import.meta.url));
export const SCHEMA_PATH = join(DEFAULT_ROOT, 'taxonomy.schema.json');

const temps: string[] = [];
after(async () => {
  await Promise.all(temps.map((d) => rm(d, { recursive: true, force: true })));
});

/** A fresh temp dir holding only the real schema. */
export async function emptyRoot(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'knowledge-'));
  temps.push(dir);
  await cp(SCHEMA_PATH, join(dir, 'taxonomy.schema.json'));
  return dir;
}

/** A temp copy of `test/fixtures/<name>` plus the real schema. */
export async function fixtureRoot(name: string): Promise<string> {
  const dir = await emptyRoot();
  await cp(join(FIXTURES, name), dir, { recursive: true });
  return dir;
}
