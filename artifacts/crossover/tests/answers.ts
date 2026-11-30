import assert from 'node:assert/strict';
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
console.log('Answers checks passed: canBuild, addOther, toggle, answersFromState, payload.');
