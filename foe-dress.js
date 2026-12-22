// The foes' cloth, hide and stone. One hue in three close shades reads as a
// lump of clay from the game's height, so every body here is built from a deep
// main tone, a clearly lighter second one and a single bright accent that
// stands against the floor of its church.
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const hex=v=>'#'+v.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('');
const grey=v=>.30*v[0]+.55*v[1]+.15*v[2];
// Same hue, `light` times the brightness and `rich` times the saturation.
export function tone(color,light=1,rich=1){
  const v=rgb(color),l=grey(v);
  return hex(v.map(n=>(l+(n-l)*rich)*light));
}
export function mingle(a,b,share){
  const u=rgb(a),v=rgb(b);
  return hex(u.map((n,i)=>n+(v[i]-n)*share));
}
// Never the hero's red scarf: amber, sea green, dyer's purple, brass, bone.
export const accents={
  ephesus:'#d99a3a',smyrna:'#d9b45a',pergamum:'#45b39a',thyatira:'#a765d8',sardis:'#d8c552',
  philadelphia:'#e08a4a',laodicea:'#e2894c',inner:'#c39bf5',babylon:'#f0c04e',spirit:'#f0b45e'
};
const accent=church=>accents[church]||accents.ephesus;
// Hounds: a dark saddle over a lighter flank, and a pale throat.
export const houndTone=([coat,back,chest,hollow,eye])=>[tone(coat,.96,1.25),tone(coat,.50,1.30),
  mingle(tone(chest,1.14,1.15),'#e9c9a2',.30),tone(hollow,.72,1.1),mingle(eye,'#ffb23e',.55)];
// Stone guards: dark core, weathered plates and gilt that catches the torches.
export const guardTone=(p,church)=>({...p,rock:tone(p.rock,.66,1.30),dark:tone(p.dark,.74,1.15),
  shell:mingle(tone(p.shell,1.10,1.15),'#d8c7a6',.20),alloy:mingle(p.alloy,accent(church),.55),
  lit:mingle(p.lit,'#ffd27a',.45)});
// Seers: a deep coat, pale sleeves and one sash in the church's accent.
export const seerTone=(colors,church)=>({...colors,coat:tone(colors.coat,.68,1.45),
  mantle:tone(colors.mantle||colors.coat,.50,1.50),sleeve:mingle(tone(colors.sleeve,1.06,.9),'#e4d3b4',.24),
  cloth:tone(colors.cloth||colors.sleeve,.84,1.3),scarf:accent(church),
  gold:mingle(colors.gold||'#b98f55','#e8b660',.45),goldLight:mingle(colors.goldLight||'#e6cc94','#ffe2a0',.5)});
const paint=(table,fn)=>Object.fromEntries(Object.entries(table).map(([church,v])=>[church,fn(v,church)]));
export const dressFoes=paint;
