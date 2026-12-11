import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_THEMES, getThemeById } from '../data/themes';
import {
  getCriticalAssetEntries,
  getSecondaryAssetUrls,
  preloadCriticalAssets,
} from './assetPreloader';

test('critical and secondary asset manifests are deduplicated and every referenced file exists in public/', () => {
  const ocean = getThemeById('ocean_blue');
  const critical = getCriticalAssetEntries(ocean, 'classic');
  assert.ok(critical.length >= 50, 'should include UI sprites + bottle vessels');

  const criticalUrls = critical.map((e) => e.url);
  assert.equal(
    new Set(criticalUrls).size,
    criticalUrls.length,
    'critical asset manifest must not contain duplicate URLs'
  );

  const reef = getThemeById('bg_ocean_reef');
  const reefCritical = getCriticalAssetEntries(reef, 'heart_bottle');
  assert.ok(
    reefCritical.some((e) => e.url === reef.bgImage),
    'active illustrated theme bgImage must be in critical preload manifest'
  );

  const secondary = getSecondaryAssetUrls('bg_ocean_reef');
  assert.equal(secondary.length, 9, 'should include remaining 9 background themes');

  for (const url of [...criticalUrls, ...secondary, ...GAME_THEMES.map((t) => t.bgImage).filter(Boolean) as string[]]) {
    const filePath = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `asset file must exist at ${filePath}`);
  }
});

test('preloadCriticalAssets reports monotonic 0..100% progress and resolves cleanly', async () => {
  const events: number[] = [];
  const res = await preloadCriticalAssets(getThemeById('ocean_blue'), 'classic', (p) => {
    events.push(p.percent);
  });

  assert.equal(res.percent, 100);
  assert.equal(res.loaded, res.total);
  assert.equal(events[events.length - 1], 100);
  for (let i = 1; i < events.length; i++) {
    assert.ok(events[i] >= events[i - 1], 'progress percentage must never decrease');
  }
});
