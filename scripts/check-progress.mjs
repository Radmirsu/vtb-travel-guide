import assert from 'node:assert/strict';
import {copy} from '../localization.js';
import {restoreJourney,journeyState} from '../progress-state.js';
const stages=copy.ru.training;
const legacy={index:2,answers:[1,0,2]};
assert.deepEqual(restoreJourney(legacy,stages),legacy);
assert.equal(journeyState(stages,legacy.answers,2).finished,true);
assert.deepEqual(restoreJourney({index:40,answers:[1,-1,2]},stages),{index:0,answers:[1,null,2]});
assert.deepEqual(restoreJourney(null,stages),{index:0,answers:[null,null,null]});
let count=0;
for(const a of [null,0,1,2])for(const b of [null,0,1,2])for(const c of [null,0,1,2])for(let index=0;index<3;index++){
 const answers=[a,b,c];const snapshot=JSON.stringify(answers);const p=journeyState(stages,answers,index);
 assert.equal(p.done,[a===1,b===0,c===2].filter(Boolean).length);
 assert.equal(p.finished,a===1&&b===0&&c===2);
 assert.equal(p.currentPassed,answers[index]===stages[index].correct);
 assert.equal(p.states.filter(s=>s==='current').length,p.currentPassed?0:1);
 assert.equal(JSON.stringify(answers),snapshot);
 for(const lang of ['ru','zh'])assert.deepEqual(journeyState(copy[lang].training,answers,index),p);
 count++;
}
for(const lang of ['ru','zh']){
 const w=copy[lang];assert.equal(w.takeaways.length,3);assert.ok(w.takeaways.every(Boolean));
 for(let done=0;done<=3;done++)assert.ok(w.progress(done,3).includes(String(done)));
}
console.log(count+' journey states, v2 persistence compatibility and both localizations passed');
