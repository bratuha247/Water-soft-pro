import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllMissionsMeta, getDailyChallengeMission, getMission } from './missions';
import { isLevelWon } from './rules';
import { solvePuzzle } from './solver';

test('all 100 missions exist, are non-won initially, and are mathematically solvable', () => {
  const meta = getAllMissionsMeta();
  assert.equal(meta.length, 100);

  for (let id = 1; id <= 100; id++) {
    const mission = getMission(id);
    assert.equal(mission.id, id);
    assert.equal(isLevelWon(mission.bottles), false, `Mission ${id} started already won`);

    const solved = solvePuzzle(mission.bottles, 9000, 100);
    assert.equal(
      solved.solvable,
      true,
      `Mission ${id} (${mission.category}) failed solvability check`
    );
    if (mission.moveLimit !== undefined) {
      assert.ok(
        solved.moves.length <= mission.moveLimit,
        `Mission ${id} optimal moves (${solved.moves.length}) exceeded moveLimit (${mission.moveLimit})`
      );
    }
  }
});

test('daily challenge generates a valid solvable mission', () => {
  const daily = getDailyChallengeMission('2026-12-10');
  assert.equal(isLevelWon(daily.bottles), false);
  const solved = solvePuzzle(daily.bottles, 8000, 100);
  assert.equal(solved.solvable, true);
});
