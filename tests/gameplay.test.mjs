import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

for (const name of ['verify-state','verify-state-gameplay','verify-jetpack','verify-pro-skills','verify-pro-barriers','verify-market-life']) {
  const result=spawnSync(process.execPath,[`tests/gameplay/${name}.cjs`],{encoding:'utf8'});
  process.stdout.write(result.stdout||'');
  process.stderr.write(result.stderr||'');
  assert.equal(result.status,0,`${name} must pass`);
}
