import assert from 'node:assert/strict';
import {fieldFrame, fieldSize} from '../field-camera.js';

const hero = {x:0, z:0, hp:100, angle:0, move:0};
for (const aspect of [4/3, 16/9, 19.5/9, 2.4]) {
  for (const [kind, distance, prior] of [
    ['village', Infinity, 10.45], ['normal', 5, 9.95], ['normal', 3, 9.42], ['boss', 4, 11.25]
  ]) {
    const oldSize = prior * Math.max(1, 1.55 / aspect);
    assert(Math.abs(oldSize / fieldSize(kind, aspect, distance) - 1.2) < 1e-9);
  }
  const field = fieldFrame(hero, [], 'boss', aspect);
  for (const distance of [0, 2, 5, 8, 19]) {
    for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 8) {
      const boss = {boss:true, hp:100, x:Math.sin(angle)*distance, z:Math.cos(angle)*distance};
      const frame = fieldFrame(hero, [hero, boss], 'boss', aspect);
      assert(Math.hypot(frame.x, frame.z) <= 2.101);
      assert(frame.size >= field.size && frame.size <= field.size * 1.161);
      if (distance <= 5) {
        const x = boss.x-frame.x, z = boss.z-frame.z;
        assert(Math.abs(.865*x-.502*z) + 1.3 <= frame.size*aspect/2);
        assert(Math.abs(.339*x+.585*z) + 1.5 <= frame.size/2);
      }
      assert.deepEqual(fieldFrame(hero, [{...boss, hp:0}], 'boss', aspect), field);
    }
  }
  // In Pergamum the back caster can be well behind the fighter. Keep their
  // head and the fighter's feet on screen throughout the opening formation.
  const pair = [{boss:true,hp:100,x:-5.83,z:-2.96}, {boss:true,hp:100,x:4.62,z:3.32}];
  const group = fieldFrame(hero,pair,'boss',aspect);
  for (const boss of pair) {
    const depth = .339*(boss.x-group.x) + .585*(boss.z-group.z);
    assert(depth-2.10 >= -group.size/2 && depth+1.00 <= group.size/2);
  }

}
console.log('Gameplay zoom and boss framing passed at four aspect ratios.');
