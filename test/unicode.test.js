import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/domain/unicode-data.js';
import { unicodeLower } from '../src/domain/unicode.js';

test('shared Unicode contract matches pinned native lowercase for every scalar mapping and sigma contexts', () => {
  assert.equal(process.versions.unicode, data.unicode, 'Review/regenerate normalization data on runtime Unicode upgrades');
  for (let point = 0; point <= 0x10ffff; point++) {
    if (point >= 0xd800 && point <= 0xdfff) continue;
    const character = String.fromCodePoint(point);
    assert.equal(unicodeLower(character), character.toLowerCase(), `U+${point.toString(16)}`);
  }
  for (const ranges of [data.cased, data.ignorable]) for (const [first,last] of ranges) for (let point = first; point <= last; point++) {
    const character = String.fromCodePoint(point);
    for (const input of [character+'Σ', 'AΣ'+character, 'A'+character+'Σ', 'AΣ'+character+'A']) {
      assert.equal(unicodeLower(input), input.toLowerCase(), JSON.stringify(input));
    }
  }
});
