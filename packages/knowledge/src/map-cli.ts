// CLI for the knowledge map.
//
//   node packages/knowledge/src/map-cli.ts            write <root>/knowledge-map.md
//   node packages/knowledge/src/map-cli.ts --check    exit 1 if the committed map is stale or missing
//   ... --root <dir>                                  use another knowledge folder (tests)
//
// Root scripts: `pnpm knowledge:map` and `pnpm knowledge:map:check`.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderMap } from './map.ts';
import { DEFAULT_ROOT, loadKnowledge } from './reader.ts';

export const MAP_FILE = 'knowledge-map.md';
const HINT = 'run pnpm knowledge:map and commit the result';

export interface CliIo {
  out: (line: string) => void;
  err: (line: string) => void;
}

const consoleIo: CliIo = {
  out: (line) => console.log(line),
  err: (line) => console.error(line),
};

/** Runs the CLI and returns its exit code. */
export async function main(args: readonly string[], io: CliIo = consoleIo): Promise<number> {
  let check = false;
  let root = DEFAULT_ROOT;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--check') check = true;
    else if (arg === '--root' && args[i + 1] !== undefined) root = args[++i] as string;
    else {
      io.err(
        `knowledge:map: unknown argument "${arg}". Usage: map-cli.ts [--check] [--root <dir>]`,
      );
      return 2;
    }
  }

  let rendered: string;
  try {
    rendered = renderMap((await loadKnowledge({ root })).list());
  } catch (err) {
    io.err(`knowledge:map: cannot read the knowledge files: ${(err as Error).message}`);
    return 1;
  }

  const file = join(root, MAP_FILE);
  if (!check) {
    await writeFile(file, rendered, 'utf8');
    io.out(`knowledge:map: wrote ${file}`);
    return 0;
  }

  let committed: string;
  try {
    committed = await readFile(file, 'utf8');
  } catch {
    io.err(`knowledge:map: ${MAP_FILE} is missing. ${HINT}.`);
    return 1;
  }
  // A Windows checkout may turn LF into CRLF; that is not a stale map.
  const differences = diffLines(committed.replace(/\r\n/g, '\n'), rendered);
  if (differences.length === 0) {
    io.out(`knowledge:map: ${MAP_FILE} is up to date.`);
    return 0;
  }
  io.err(`knowledge:map: ${MAP_FILE} is out of date (${differences.length} line(s) differ).`);
  for (const line of differences.slice(0, 5)) io.err(line);
  if (differences.length > 5) io.err(`  … and ${differences.length - 5} more`);
  io.err(`Fix: ${HINT}.`);
  return 1;
}

/** Line-by-line comparison: one summary line per position where the two texts differ. */
export function diffLines(committed: string, expected: string): string[] {
  const a = committed.split('\n');
  const b = expected.split('\n');
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === b[i]) continue;
    out.push(`  line ${i + 1}: committed ${show(a[i])}, expected ${show(b[i])}`);
  }
  return out;
}

function show(line: string | undefined): string {
  return line === undefined ? '(no line)' : JSON.stringify(line);
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
