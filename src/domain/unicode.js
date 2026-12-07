import data from './unicode-data.js';

function contains(ranges, point) {
  let start = 0, end = ranges.length - 1;
  while (start <= end) {
    const middle = (start + end) >> 1;
    const [first, last] = ranges[middle];
    if (point < first) end = middle - 1;
    else if (point > last) start = middle + 1;
    else return true;
  }
  return false;
}

// Frozen casing keeps browsers and database consistent. Greek final sigma is
// the locale-independent contextual rule; no accent folding or locale overrides.
export function unicodeLower(input) {
  const characters = [...input];
  return characters.map((character, position) => {
    const point = character.codePointAt(0);
    if (point !== 931) return data.lower[point] ?? character;
    let before = position - 1, after = position + 1;
    while (before >= 0 && contains(data.ignorable, characters[before].codePointAt(0))) before--;
    while (after < characters.length && contains(data.ignorable, characters[after].codePointAt(0))) after++;
    const precedingCased = before >= 0 && contains(data.cased, characters[before].codePointAt(0));
    const followingCased = after < characters.length && contains(data.cased, characters[after].codePointAt(0));
    return precedingCased && !followingCased ? 'ς' : 'σ';
  }).join('');
}
