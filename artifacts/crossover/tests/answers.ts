import assert from 'node:assert/strict';
import { hintSeen, markHintSeen } from '../src/lib/hint';
import { addOther, answersFromState, canBuild, emptyAnswers, toAnswersPayload, toggle } from '../src/lib/answers';

assert.equal(canBuild(emptyAnswers()), false, 'empty answers cannot build');
assert.equal(canBuild({ ...emptyAnswers(), major: 'MIS', career_paths: ['exploring'], hobbies: ['Gym'] }), true);
assert.equal(canBuild({ ...emptyAnswers(), major: '   ', career_paths: ['exploring'], hobbies: ['Gym'] }), false, 'blank major');
assert.equal(canBuild({ ...emptyAnswers(), major: 'MIS', career_paths: [], hobbies: ['Gym'] }), false, 'no career path');
assert.equal(canBuild({ ...emptyAnswers(), major: 'MIS', career_paths: ['exploring'], hobbies: [] }), false, 'no hobby');

assert.deepEqual(addOther(['Gym'], '  gym '), ['Gym'], 'case-insensitive dedupe');
assert.deepEqual(addOther(['Gym'], '   '), ['Gym'], 'empty ignored');
assert.deepEqual(addOther([], '  rock   climbing  '), ['rock climbing'], 'trims and collapses spaces');
const long = addOther([], 'a'.repeat(200));
assert.equal(long.length, 1);
assert.equal(long[0].length, 40, 'capped at 40 chars');
const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
assert.deepEqual(addOther(eight, 'ninth'), eight, 'a 9th item is ignored');
assert.deepEqual(addOther([], '  board   GAMES ', 8, ['Gym', 'Board games']), ['Board games'], 'typed preset selects the preset');
assert.deepEqual(addOther(['Board games'], 'board games', 8, ['Board games']), ['Board games'], 'typed preset already selected');
assert.deepEqual(addOther(['Gym'], 'Sailing', 8, ['Gym', 'Board games']), ['Gym', 'Sailing'], 'non-preset kept as typed');

const once = toggle<string>([], 'consulting', 6);
assert.deepEqual(once, ['consulting'], 'toggle adds');
assert.deepEqual(toggle(once, 'consulting', 6), [], 'toggle removes');
assert.deepEqual(toggle(['consulting'], 'exploring', 6), ['consulting', 'exploring'], 'exploring alongside others');
assert.deepEqual(toggle(['a', 'b'], 'c', 2), ['a', 'b'], 'no-op at max');
assert.deepEqual(toggle(['a', 'b'], 'a', 2), ['b'], 'can remove at max');

const fromLegacy = answersFromState({ answers: null, input_text: 'x'.repeat(500) });
assert.equal(fromLegacy.about?.length, 280, 'legacy text seeds about, capped at 280');
assert.equal(answersFromState({ answers: null, input_text: '' }).about, null);
const saved = { ...emptyAnswers(), major: 'MIS', career_paths: ['exploring' as const], hobbies: ['Gym'] };
assert.equal(answersFromState({ answers: saved, input_text: 'ignored' }), saved, 'saved answers win');

assert.deepEqual(
  toAnswersPayload({ major: ' MIS ', career_paths: ['exploring'], industries: [], hobbies: ['Gym'], first_name: '  ', school: ' UT ', year: '', about: ' hi ' }),
  { major: 'MIS', career_paths: ['exploring'], industries: [], hobbies: ['Gym'], first_name: null, school: 'UT', year: null, about: 'hi' },
  'payload trims and nulls empty optionals',
);
// hint: storage that throws must never break the page.
{
  const g = globalThis as { localStorage?: unknown };
  const had = Object.prototype.hasOwnProperty.call(g, 'localStorage');
  const prev = g.localStorage;
  const boom = () => { throw new Error('storage blocked'); };
  Object.defineProperty(g, 'localStorage', { configurable: true, get: boom });
  assert.equal(hintSeen(), false, 'throwing storage getter: hint not seen');
  assert.doesNotThrow(() => markHintSeen(), 'throwing storage getter: mark no-ops');
  Object.defineProperty(g, 'localStorage', { configurable: true, writable: true, value: { getItem: boom, setItem: boom } });
  assert.equal(hintSeen(), false, 'throwing getItem: hint not seen');
  assert.doesNotThrow(() => markHintSeen(), 'throwing setItem: mark no-ops');
  const mem = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  assert.equal(hintSeen(), false, 'fresh storage: hint not seen');
  markHintSeen();
  assert.equal(hintSeen(), true, 'after mark: hint seen');
  assert.ok(mem.has('crossover.swipeHint.v1'), 'uses versioned key');
  g.localStorage = undefined;
  assert.equal(hintSeen(), false, 'missing storage: hint not seen');
  assert.doesNotThrow(() => markHintSeen(), 'missing storage: mark no-ops');
  if (had) g.localStorage = prev; else delete g.localStorage;
}
console.log('Answers checks passed: canBuild, addOther, toggle, answersFromState, payload, hint.');
