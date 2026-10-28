import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
// Exercise the actual game's save migration and audio bridge in the existing harness.
const harness=fs.readFileSync('tests/gameplay/verify-state.cjs','utf8');
vm.runInNewContext(harness+`
app.run("goHome();OyaGame.setRadioPreferences({selected:'station_a',favourites:['station_a','station_a','bad id'],volume:.35,muted:true,effectsVolume:.4});let r=OyaGame.radioPreferences();check(r.selected==='station_a'&&r.favourites.length===1&&r.volume===.35&&r.effectsVolume===.4,'Radio prefs sanitised');check(cleanCareer({settings:{music:false,volume:.2}}).settings.radio.volume===.65,'Legacy defaults');start();soundEnabled=true;check(soundIsPlaying(),'Original music on');OyaGame.duckMusic(true);check(!soundIsPlaying(),'Radio mutes music');check(career.settings.music&&career.settings.sounds,'Original preferences and effects preserved');pause();OyaGame.duckMusic(false);check(!soundIsPlaying(),'Paused game music remains paused');pause();check(soundIsPlaying(),'Music restored on resume');persist();");
const reload=boot();reload.el('profileSelect').value=app.run('activeId');reload.el('continuePlayer').onclick();
reload.run("const r=OyaGame.radioPreferences();if(r.selected!=='station_a'||r.volume!==.35||r.favourites.length!==1||r.effectsVolume!==.4)throw Error('Radio preferences lost on reload');");
console.log('PASS: radio preferences survive reload, legacy saves migrate, music ducking preserves effects and pause state.');
`,{require:createRequire(import.meta.url),console,process});
