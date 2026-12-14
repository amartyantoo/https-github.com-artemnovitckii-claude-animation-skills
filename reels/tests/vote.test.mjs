import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const context=vm.createContext({});
const library=readFileSync(new URL('../art_v2/perilvote/assets.js',import.meta.url),'utf8');
vm.runInContext(library,context);
const canvas={font:'',save(){},restore(){},measureText(s){return {width:[...s].length*20}}};

test('long decisions wrap on equal cards and preserve every non-space glyph',()=>{
  const choices=[
    'Submit the authenticated original and expose your brother’s identity.',
    'Give the defense an anonymous copy that the court may reject.',
    'Trust an examiner to verify it privately before the hearing.',
  ];
  const layout=context.choiceCards(canvas,choices,706);
  assert.ok(layout.rows>1);
  assert.ok(layout.px>=25);
  for(let i=0;i<3;i++){
    assert.equal(layout.lines[i].join('').replace(/\s/g,''),choices[i].replace(/\s/g,''));
    assert.ok(layout.lines[i].every(line=>canvas.measureText(line).width<=706));
  }
});

test('unreadably long decisions fail with context instead of losing words',()=>{
  assert.throws(()=>context.choiceCards(canvas,['A'.repeat(3000),'Wait','Speak'],706),
    /Preserve the original choices/);
});
