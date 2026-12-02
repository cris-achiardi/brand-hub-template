// The knowledge reader: loads every entry under a knowledge root, validates its header against the
// root's taxonomy.schema.json, and answers list / get / filter.

import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';
import { h2Sections, splitFrontmatter } from './markdown.ts';
import type {
  Channel,
  EntryType,
  Frontmatter,
  Project,
  Scope,
  Status,
  Tag,
} from './frontmatter.ts';

/** One knowledge file. */
export interface Entry {
  id: string;
  /** Relative to the knowledge root, POSIX separators, e.g. `brand/voice-and-tone.md`. */
  path: string;
  frontmatter: Frontmatter;
  /** The Markdown after the header. */
  body: string;
  /** Text of each `## ` heading in the body, in order, ignoring fenced code blocks. */
  sections: string[];
}

/** Filter keys. Every key given must match (AND). Omitted keys match everything. */
export interface Query {
  type?: EntryType;
  /** Matches when the entry's `tags` include it. */
  tag?: Tag;
  /** Matches when the entry's `channel` includes it, or is `[all]`. */
  channel?: Channel;
  scope?: Scope;
  project?: Project;
  status?: Status;
}

export interface Knowledge {
  /** Every entry, sorted by id. */
  list(): Entry[];
  get(id: string): Entry | undefined;
  /** Entries matching every key of `q`, sorted by id. */
  filter(q: Query): Entry[];
}

export interface LoadOptions {
  /** The knowledge folder. Defaults to the repo's `knowledge/`, found from this package's location. */
  root?: string;
}

/** Why a file was rejected. `path` is relative to the knowledge root; `fields` are header keys. */
export class KnowledgeError extends Error {
  readonly path: string;
  readonly fields: string[];

  constructor(path: string, message: string, fields: string[] = []) {
    super(`${path}: ${message}`);
    this.name = 'KnowledgeError';
    this.path = path;
    this.fields = fields;
  }
}

const SCHEMA_FILE = 'taxonomy.schema.json';

/**
 * `packages/knowledge/{src,dist}/reader.*` → `<repo>/knowledge/`. Resolved from this module's URL,
 * so it does not depend on the caller's working directory.
 */
export const DEFAULT_ROOT = fileURLToPath(new URL('../../../knowledge/', import.meta.url));

export async function loadKnowledge(options: LoadOptions = {}): Promise<Knowledge> {
  const root = options.root ?? DEFAULT_ROOT;
  const files = await entryFiles(root);
  if (files.length === 0) return createKnowledge([]);

  const validate = await compileSchema(root);
  const byId = new Map<string, Entry>();
  for (const file of files) {
    const entry = await readEntry(root, file, validate);
    const other = byId.get(entry.id);
    if (other) {
      throw new KnowledgeError(
        entry.path,
        `duplicate id "${entry.id}", also used by ${other.path}`,
        ['id'],
      );
    }
    byId.set(entry.id, entry);
  }
  return createKnowledge([...byId.values()]);
}

/**
 * Absolute paths of every `*.md` inside a subfolder of `root`, at any depth, in a stable order.
 * Files directly in `root` (README.md, taxonomy.md, knowledge-map.md) are not entries.
 */
async function entryFiles(root: string): Promise<string[]> {
  const top = await readdir(root, { withFileTypes: true });
  const out: string[] = [];
  for (const dirent of top) {
    if (!dirent.isDirectory()) continue;
    const found = await readdir(join(root, dirent.name), { recursive: true, withFileTypes: true });
    for (const f of found) {
      if (f.isFile() && f.name.endsWith('.md')) out.push(join(f.parentPath, f.name));
    }
  }
  return out.sort();
}

type Validate = ((data: unknown) => boolean) & { errors?: ErrorObject[] | null };

async function compileSchema(root: string): Promise<Validate> {
  const schemaPath = join(root, SCHEMA_FILE);
  let schema: unknown;
  try {
    schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  } catch (err) {
    throw new KnowledgeError(
      SCHEMA_FILE,
      `cannot read the schema at ${schemaPath}: ${String(err)}`,
    );
  }
  // Same settings as scripts/taxonomy-check.mjs. strictRequired is off: it flags `required` inside
  // the oneOf branches even though scope/project are declared at the top level.
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  return ajv.compile(schema as object);
}

async function readEntry(root: string, file: string, validate: Validate): Promise<Entry> {
  const path = relative(root, file).split(sep).join('/');
  const text = await readFile(file, 'utf8');
  const { header, body } = splitFrontmatter(text);
  if (header === null) {
    throw new KnowledgeError(
      path,
      'missing header: the file must start with a YAML block fenced by --- lines',
    );
  }

  let data: unknown;
  try {
    data = parseYaml(header);
  } catch (err) {
    throw new KnowledgeError(path, `unparseable header: ${(err as Error).message}`);
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new KnowledgeError(path, 'unparseable header: expected a YAML mapping of fields');
  }

  if (!validate(data)) {
    const errors = validate.errors ?? [];
    const fields = [...new Set(errors.map(fieldOf))];
    const details = [...new Set(errors.map((e) => `${fieldOf(e)} ${e.message ?? 'is invalid'}`))];
    throw new KnowledgeError(path, `invalid header: ${details.join('; ')}`, fields);
  }

  const frontmatter = data as Frontmatter;
  return { id: frontmatter.id, path, frontmatter, body, sections: h2Sections(body) };
}

/** The header field an Ajv error is about. */
function fieldOf(e: ErrorObject): string {
  const top = e.instancePath.split('/')[1];
  if (top) return top;
  if (e.keyword === 'required') return String(e.params.missingProperty);
  if (e.keyword === 'additionalProperties') return String(e.params.additionalProperty);
  if (e.keyword === 'oneOf') return 'scope/project';
  return '(header)';
}

function createKnowledge(entries: Entry[]): Knowledge {
  const sorted = [...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const byId = new Map(sorted.map((e) => [e.id, e]));
  return {
    list: () => [...sorted],
    get: (id) => byId.get(id),
    filter: (q) => sorted.filter((e) => matches(e.frontmatter, q)),
  };
}

function matches(fm: Frontmatter, q: Query): boolean {
  if (q.type !== undefined && fm.type !== q.type) return false;
  if (q.status !== undefined && fm.status !== q.status) return false;
  if (q.scope !== undefined && fm.scope !== q.scope) return false;
  if (q.project !== undefined && fm.project !== q.project) return false;
  if (q.tag !== undefined && !fm.tags.includes(q.tag)) return false;
  if (q.channel !== undefined && !fm.channel.includes(q.channel) && !fm.channel.includes('all')) {
    return false;
  }
  return true;
}
