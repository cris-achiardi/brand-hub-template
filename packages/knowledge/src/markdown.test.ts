import { test } from 'node:test';
import assert from 'node:assert/strict';
import { h2Sections, splitFrontmatter } from './markdown.ts';

test('splitFrontmatter: header and body', () => {
  assert.deepEqual(splitFrontmatter('---\nid: a\n---\n## One\n'), {
    header: 'id: a',
    body: '## One\n',
  });
});

test('splitFrontmatter: CRLF line endings and a UTF-8 BOM are accepted', () => {
  const split = splitFrontmatter('﻿---\r\nid: a\r\n---\r\n## One\r\n');
  assert.equal(split.header, 'id: a');
  assert.deepEqual(h2Sections(split.body), ['One']);
});

test('splitFrontmatter: no header when the file does not open with ---, or never closes it', () => {
  assert.equal(splitFrontmatter('# Title\n---\nid: a\n---\n').header, null);
  assert.equal(splitFrontmatter('---\nid: a\n## One\n').header, null);
  assert.equal(splitFrontmatter('').header, null);
});

test('h2Sections: only level-2 headings', () => {
  assert.deepEqual(h2Sections('# H1\n## Two\n### Three\n##NoSpace\n  ## Indented\n'), [
    'Two',
    'Indented',
  ]);
});

test('h2Sections: a fence closes only on the same character, at least as long', () => {
  const body = ['````', '```', '## in', '````', '## out', '~~~~', '~~~', '## in', '~~~~'].join(
    '\n',
  );
  assert.deepEqual(h2Sections(body), ['out']);
});

test('h2Sections: an unclosed fence hides the rest of the body', () => {
  assert.deepEqual(h2Sections('## Before\n```\n## After\n'), ['Before']);
});
