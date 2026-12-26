import { noiseState } from './noiseState';

test.each([
  [null, 'waiting'],
  [52, 'quiet'],
  [53, 'lively'],
  [75, 'lively'],
  [76, 'loud']
])('a room at %s dB with a limit of 75 is %s', (level, key) => {
  expect(noiseState(level, 75).key).toBe(key);
});
