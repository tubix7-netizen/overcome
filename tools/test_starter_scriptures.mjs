import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compareGear} from '../equipment.js';
import {abandonChurch,newGame,normalizeState,setPilgrim,startChurch} from '../journey.js';
import {availableScriptures,claimScriptureChapter,collectableScriptureIds,preferredScriptures,scriptureBonuses} from '../treasures.js';

const enter=(state,loadout)=>startChurch(state,'ephesus',()=>.21,loadout);

for(const [gender,name,id,stat,bonus,slot,affix] of [
  ['male','형제','proverbs24','defense',.05,'shield','dr'],
  ['female','자매','matthew24','speedBonus',.08,'boots','spd']
]){
  test(`${id} is owned and preselected from creation`,()=>{
    const state=newGame();
    assert.deepEqual(availableScriptures(state),[]);
    assert(setPilgrim(state,{gender,name}));
    assert.deepEqual(availableScriptures(state),[id]);
    assert.deepEqual(preferredScriptures(state),[id]);
    assert(!collectableScriptureIds.includes(id));
    assert.equal(scriptureBonuses(state)[stat],0);

    assert(enter(state));
    assert.deepEqual(state.run.scriptureLoadout,[id]);
    assert.equal(scriptureBonuses(state)[stat],bonus);
    const gear={id:'sample',name:'장비',rar:'rare',slot,aff:[{k:affix,v:.05}]};
    const comparison=compareGear(state,gear).find(row=>row.key===stat);
    assert.equal(comparison.before,bonus);
    assert.equal(comparison.after,bonus+.05);

    assert(abandonChurch(state));
    assert(enter(state,[]));
    const restored=normalizeState(state);
    assert.deepEqual(availableScriptures(restored),[id]);
    assert.deepEqual(preferredScriptures(restored),[]);
    assert.deepEqual(restored.run.scriptureLoadout,[]);
    assert.equal(scriptureBonuses(restored)[stat],0);
  });

  test(`${id} migrates old records without displacing a chosen loadout`,()=>{
    const legacy=newGame();
    // Older female records could already have Matthew 24 in their archive.
    if(gender==='female')claimScriptureChapter(legacy,id);
    assert(enter(legacy,[]));
    legacy.pilgrim={gender,name};
    const migrated=normalizeState(legacy);
    assert.deepEqual(availableScriptures(migrated),[id]);
    assert.deepEqual(preferredScriptures(migrated),[id]);
    assert.deepEqual(migrated.run.scriptureLoadout,[id]);
    assert.equal(scriptureBonuses(migrated)[stat],bonus);
    assert.deepEqual(normalizeState(migrated).run.scriptureLoadout,[id]);

    const chosen=['john1','samuel17','psalm23'];
    legacy.scriptureChapters=[...(legacy.scriptureChapters||[]),...chosen];
    legacy.scripturePreference=chosen;
    legacy.run.scriptureLoadout=chosen;
    const curated=normalizeState(legacy);
    assert(availableScriptures(curated).includes(id));
    assert.deepEqual(preferredScriptures(curated),chosen);
    assert.deepEqual(curated.run.scriptureLoadout,chosen);
  });
}
