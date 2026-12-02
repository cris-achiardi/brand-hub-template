// The header (frontmatter) of a knowledge file, as a TypeScript type.
//
// Hand-written from knowledge/taxonomy.schema.json. The vocabularies are `as const` arrays so the
// drift test (frontmatter.test.ts) can compare them with the schema's enums at runtime; each union
// type is derived from its array, so the type and the array cannot disagree.

export const ENTRY_TYPES = [
  'principle',
  'voice',
  'anti-pattern',
  'positioning',
  'product',
  'reference',
] as const;

export const SCOPES = ['org-wide'] as const;

export const PROJECTS = ['example-project'] as const;

export const STATUSES = ['final', 'wip', 'draft'] as const;

export const AUDIENCES = ['customers', 'team', 'everyone'] as const;

export const CHANNELS = ['all', 'social', 'newsletter', 'email', 'website', 'sales'] as const;

export const EVIDENCE = ['decided', 'observed'] as const;

export const TAGS = [
  'voice',
  'positioning',
  'audience',
  'messaging',
  'writing-craft',
  'visual-identity',
  'naming',
  'product',
] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];
export type Scope = (typeof SCOPES)[number];
export type Project = (typeof PROJECTS)[number];
export type Status = (typeof STATUSES)[number];
export type Audience = (typeof AUDIENCES)[number];
export type Channel = (typeof CHANNELS)[number];
export type Evidence = (typeof EVIDENCE)[number];
export type Tag = (typeof TAGS)[number];

/** A calendar date written `YYYY-MM-DD` (the schema checks it is a real date). */
export type IsoDate = string;

interface FrontmatterFields {
  id: string;
  title: string;
  description: string;
  type: EntryType;
  status: Status;
  audience: Audience[];
  /** `['all']` alone, or one or more specific channels. */
  channel: Channel[];
  load_when: string;
  /** Three to six tags. */
  tags: Tag[];
  related?: string[];
  evidence: Evidence;
  source?: string;
  last_updated: IsoDate;
  confirmed?: IsoDate | null;
  note?: string;
}

/** Exactly one of `scope` or `project` is set. */
export type Frontmatter = FrontmatterFields &
  ({ scope: Scope; project?: never } | { project: Project; scope?: never });

/** Every key of `Frontmatter`, for the drift test against the schema's `properties`. */
export const FRONTMATTER_KEYS = [
  'id',
  'title',
  'description',
  'type',
  'scope',
  'project',
  'status',
  'audience',
  'channel',
  'load_when',
  'tags',
  'related',
  'evidence',
  'source',
  'last_updated',
  'confirmed',
  'note',
] as const satisfies readonly (keyof Frontmatter)[];

// Compile-time half of the key drift guard: fails typecheck if Frontmatter gains a key that
// FRONTMATTER_KEYS does not list.
type MissingKeys = Exclude<keyof Frontmatter, (typeof FRONTMATTER_KEYS)[number]>;
const _allKeysListed: [MissingKeys] extends [never] ? true : MissingKeys = true;
void _allKeysListed;
