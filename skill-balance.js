// Skill power tuning. Every attack skill was measured in the same arena
// (a group of four and a lone foe, damage over eight seconds divided by the
// cooldown, at mastery 0 and 4) and scaled toward the middle of the field,
// so no skill of the same tier towers over or trails the others.
const balance={
  sword:{first:{origin:.72,'flash-thrust':1.3,'host-blades':.66}},
  greatsword:{first:{origin:.95,cyclone:.9,'skyfall-leap':1.2}},
  bow:{first:{origin:1.12,'sky-piercer':1.35,'arrow-rain':1.12}},
  scales:{first:{origin:.95,'ball-lightning':1.9,thunderfall:1.35}},
  wand:{first:{}}
};
export function skillBalance(weapon,slot,id){
  const group=balance[weapon]?.[slot?'second':'first'];
  return group?.[id]??1;
}
