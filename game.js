'use strict';
const SAVE = 'bizimEv1';
const rnd = a => a[Math.random()*a.length|0];
const clamp = (v,a=0,b=100) => Math.max(a, Math.min(b, v));
let G = null;
let paused = false;
const R = {};            // kayda girmeyen anlık durum: id -> {x,y,path,act,queue,...}
let pets = {}, visitors = [];
let uid = Date.now() % 1e6;

function newGame(sims) {
  G = {v:3, money:400, t:1440+8*60, speed:1, size:18, wall:'#f3d9df', floors:{...ROOM_FLOORS}, loc:'home', sims, couple:sims.slice(0,2).map(s=>s.id), sel:0, love:60,
    objects:startObjects(), rel:{}, pets:[], deco:[], quest:0, auto:true, preg:null, stats:{}, billDay:7, daily:{}};
  ensure(); save();
}
function startObjects() {
  return [['bed2',0,0],['wardrobe',5,0],['fridge',11,0],['stove',12,0],['counter',13,0],['table',12,3],['toilet',0,7],['sink',3,7],['shower',0,10],['sofa',11,11],['tv',11,14],['plant',17,7],['plant',0,12]]
    .map(([k,x,y]) => ({id:++uid,k,x,y,r:0}));
}
// Eski kayıtları büyük eve taşı: karakterler, eşyalar ve süsler kalır
function migrate() {
  if (G.v >= 3) return;
  if (G.v !== 2) {           // 8×8 tek oda
    const base = startObjects(), have = {};
    base.forEach(o => have[o.k] = (have[o.k]||0)+1);
    let refund = 0;
    for (const o of G.objects) { if (have[o.k]) have[o.k]--; else refund += o.k === 'crib' ? 0 : OBJECTS[o.k]?.price || 0; }
    if (G.objects.some(o => o.k === 'crib')) base.push({id:++uid,k:'crib',x:7,y:0,r:0});
    Object.assign(G, {v:3, size:18, objects:base, floors:{...ROOM_FLOORS}, wall:'#f3d9df', couple:G.sims.slice(0,2).map(s=>s.id), loc:'home', money:Math.min(G.money,400) + refund, preg:null});
    return;
  }
  // 12×12 odalı ev: her eşya kendi odasıyla birlikte kayar
  for (const o of G.objects) {
    if (o.y < 5 && o.x < 12) { if (o.x >= 6) o.x += 3; }
    else if (o.x < 4 && o.y < 8) o.y += 2;
    else if (o.x < 4 && o.y < 12) o.y += 4;
    else { o.x += 6; o.y += o.y < 5 ? 0 : 2; if (o.x > 17 && G.size === 12) o.x -= 4; }
  }
  Object.assign(G, {v:3, size:G.size + 6, loc:'home'});
  const placed = G.objects; G.objects = [];
  for (const o of placed) {
    if (!fits(o.k,o.x,o.y,o.r)) for (let j=G.size-1;j>=7;j--) { let i = G.size-1; while (i>=6 && !fits(o.k,i,j,o.r)) i--; if (i>=6) { o.x = i; o.y = j; break; } }
    G.objects.push(o);
  }
}

// ───── Odalar: yatak ve mutfak üstte; solda banyo ve hobi; kalanı salon ─────
const roomOf = (i,j) => j < 7 && i < 18 ? (i < 9 ? 'yatak' : 'mutfak') : i < 6 && j < 12 ? 'banyo' : i < 6 && j < 18 ? 'hobi' : 'salon';
const WALL_SEGS = (() => {
  const a = [];
  for (let x=0;x<18;x++) if (![6,7,12,13].includes(x)) a.push({x, y:7, h:true});
  for (let x=0;x<6;x++) a.push({x, y:12, h:true});
  for (let y=7;y<18;y++) if (![9,14,15].includes(y)) a.push({x:6, y, h:false});
  for (let y=0;y<7;y++) if (y!==3 && y!==4) a.push({x:9, y, h:false});
  return a;
})();
const WALL_SET = new Set(WALL_SEGS.map(w => (w.h?'h':'v') + w.x + ',' + w.y));
const walled = (ax,ay,bx,by) => G.loc === 'home' && WALL_SET.has(ay !== by ? 'h'+ax+','+Math.max(ay,by) : 'v'+Math.max(ax,bx)+','+ay);
const inCouple = s => G.couple.includes(s.id);
const isCouple = (a,b) => a && b && a.id !== b.id && inCouple(a) && inCouple(b);

function newSim(name, look, trait, age='adult') {
  return {id:++uid, name, look, trait, age, born:0, needs:{hunger:80,energy:90,bladder:80,hygiene:85,fun:70,social:70}, skills:{cook:0,charisma:0,logic:0,art:0,fit:0}, job:null, away:0, grow:0};
}
function save() { if (G) try { localStorage.setItem(SAVE, JSON.stringify(G)); } catch (e) {} }
function load() {
  try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d && d.sims && d.sims.length) { G = d; uid = Math.max(uid, ...d.sims.map(s=>s.id), ...d.objects.map(o=>o.id)) + 1; migrate(); ensure(); save(); return true; } } catch (e) {}
  return false;
}

// ───── Mekân ─────
const home = () => G.loc === 'home';
const editable = () => G.loc === 'home' || G.loc === 'garden';
const lot = () => G.loc === 'garden' ? {n:LOTS.garden.n, floor:'#6fae5a', outdoor:true, objs:G.garden} : home() ? {n:G.size, floor:G.floors.salon, wall:G.wall, objs:G.objects} : {...LOTS[G.loc], objs:LOTS[G.loc].objs.map(([k,x,y],i) => ({id:-1-i,k,x,y,r:0}))};
const dim = o => { const d = OBJECTS[o.k]; return o.r ? [d.d,d.w] : [d.w,d.d]; };
const objById = id => lot().objs.find(o => o.id === id);
function blockedGrid(skip) {
  const L = lot(), n = L.n, b = Array.from({length:n}, () => Array(n).fill(false));
  for (const o of L.objs) {
    if (o.id === skip || OBJECTS[o.k].flat) continue;
    const [w,d] = dim(o);
    for (let i=o.x;i<o.x+w;i++) for (let j=o.y;j<o.y+d;j++) if (b[i]) b[i][j] = true;
  }
  return b;
}
function fits(k, x, y, r, skip) {
  const [w,d] = dim({k,r}), n = lot().n;
  if (x<0 || y<0 || x+w>n || y+d>n) return false;
  const flat = OBJECTS[k].flat;
  if (home()) for (let i=x;i<x+w;i++) for (let j=y;j<y+d;j++) if (i>x && walled(i-1,j,i,j) || j>y && walled(i,j-1,i,j)) return false;
  return !lot().objs.some(o => { if (o.id === skip || !!OBJECTS[o.k].flat !== !!flat) return false; const [ow,od] = dim(o); return x < o.x+ow && x+w > o.x && y < o.y+od && y+d > o.y; });
}
function freeTile() {
  const b = blockedGrid(), free = [];
  b.forEach((col,i) => col.forEach((v,j) => { if (!v) free.push([i,j]); }));
  return free.length ? rnd(free) : [0,0];
}
// BFS: goal karelerinden birine yol
function path(from, goals) {
  const b = blockedGrid(), n = b.length;
  const sx = clamp(Math.round(from[0]),0,n-1), sy = clamp(Math.round(from[1]),0,n-1);
  const key = (x,y) => x*100+y, want = new Set(goals.map(([x,y]) => key(x,y)));
  const prev = new Map([[key(sx,sy), null]]), q = [[sx,sy]];
  while (q.length) {
    const [x,y] = q.shift();
    if (want.has(key(x,y))) { const p = []; let c = [x,y]; while (c) { p.unshift(c); c = prev.get(key(...c)); } return p.slice(1); }
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x+dx, ny = y+dy;
      if (nx<0||ny<0||nx>=n||ny>=n||b[nx][ny]||prev.has(key(nx,ny))||walled(x,y,nx,ny)) continue;
      prev.set(key(nx,ny), [x,y]); q.push([nx,ny]);
    }
  }
  return null;
}
const around = (x,y,w,d) => { const a = []; const add = (gx,gy,ix,iy) => { if (!walled(gx,gy,ix,iy)) a.push([gx,gy]); }; for (let i=x;i<x+w;i++) { add(i,y+d,i,y+d-1); add(i,y-1,i,y); } for (let j=y;j<y+d;j++) { add(x+w,j,x+w-1,j); add(x-1,j,x,j); } return a; };

// ───── Kişiler ─────
const rt = id => R[id] || (R[id] = {x:null,y:null,path:[],act:null,queue:[],idle:0,flip:false,say:null});
const present = s => !s.away;
const walkers = () => G.sims.filter(s => present(s) && s.age !== 'baby');
const adults = () => G.sims.filter(s => s.age === 'adult');
const selected = () => G.sims[G.sel] || G.sims[0];
const mood = s => { const v = Object.values(s.needs); return (v.reduce((a,b)=>a+b,0)/v.length + Math.min(...v)) / 2; };
function placeSims() {
  const used = [];
  for (const s of walkers()) {
    const r = rt(s.id); let p, i = 0;
    do p = freeTile(); while (used.some(u => u[0]===p[0] && u[1]===p[1]) && i++ < 20);
    used.push(p); Object.assign(r, {x:p[0], y:p[1], path:[], act:null, queue:[]});
  }
  for (const p of G.pets) { const t = freeTile(); pets[p.id] = {x:t[0], y:t[1], path:[], wait:2, flip:false}; }
}
function say(id, text, secs=3.5) { rt(id).script = [{from:0, until:performance.now()+secs*1000, text}]; }
// Satırlar sırayla: bir sen, bir karşıdaki
function converse(a, b, lines) {
  const t = performance.now(); rt(a).script = []; rt(b).script = [];
  rt(a).busy = rt(b).busy = t + lines.length*2300;
  lines.forEach((text,i) => rt(i%2 ? b : a).script.push({from:t+i*2300, until:t+i*2300+2250, text}));
}
const speech = id => { const t = performance.now(); return rt(id).script?.find(l => t >= l.from && t < l.until)?.text; };

// Bir işi sıraya al. t: {type:'walk'|'obj'|'social'|'baby'|'pet', ...}
function order(sim, t, auto) {
  if (!sim || sim.age === 'baby' || sim.away) return;
  const r = rt(sim.id);
  if (!auto) { if (r.act && !r.act.started) r.act = null; if (t.type === 'walk') { r.act = null; r.queue = []; } else if (r.act && r.act.auto) r.act = null; }
  t.auto = auto;
  if (r.queue.length < 4) r.queue.push(t);
}
function cancel(sim, i) { const r = rt(sim.id); if (i === 0 && r.act) { r.act = null; r.path = []; } else r.queue.splice(r.act ? i-1 : i, 1); }
function taskName(t) {
  if (t.type === 'walk') return '🚶 Yürü';
  if (t.type === 'obj') return `${ACTS[t.a].e} ${ACTS[t.a].n}`;
  if (t.type === 'social') return `${SOCIAL[t.a].e} ${SOCIAL[t.a].n}`;
  if (t.type === 'baby') return `${BABY_ACTS[t.a].e} ${BABY_ACTS[t.a].n}`;
  return t.a === 'walkdog' ? '🦮 Gezdir' : t.a === 'play' ? '🧶 Hayvanla oyna' : '🤚 Hayvanı sev';
}
function pos(id) {
  const sim = G.sims.find(s => s.id === id);
  if (sim) return sim.age === 'baby' ? null : rt(id);
  return visitors.find(v => v.id === id) || null;
}

function startTask(s, r) {
  const t = r.queue.shift(); r.act = t; r.path = [];
  const fail = m => { if (!t.auto) toast(m); r.act = null; };
  let goals;
  if (t.type === 'walk') goals = [[t.x,t.y]];
  else if (t.type === 'obj') {
    const o = objById(t.obj); if (!o) return fail('Eşya artık yok');
    const a = ACTS[t.a];
    if (a.cost && G.money < a.cost) return fail('Yeterli paran yok');
    if (a.harvest && o.ready > G.t) return fail('Henüz büyümedi, yarın tekrar bak 🌱');
    if (a.daily && G.daily[a.daily] === day()) return fail('Bugün bunu zaten yaptın, yarın tekrar gel');
    const cap = OBJECTS[o.k].cap || 1;
    if (a.pose && walkers().filter(p => p.id!==s.id && rt(p.id).act?.obj === o.id && rt(p.id).act.started).length >= cap) return fail('Orası dolu');
    goals = around(o.x,o.y,...dim(o));
  } else {
    let p;
    if (t.type === 'social') p = pos(t.who);
    else if (t.type === 'baby') { const c = G.objects.find(o => o.k==='crib'); p = home() && c ? {x:c.x,y:c.y} : null; }
    else p = pets[t.pet];
    if (!p) return fail('Şu an ulaşılamıyor');
    goals = around(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  const route = path([r.x,r.y], goals);
  if (!route) return fail('Oraya yol yok');
  r.path = route;
}

function begin(s, r) {
  const t = r.act;
  if (t.type === 'walk') { r.act = null; return; }
  t.started = true; t.done = 0;
  if (t.type === 'obj') {
    const a = ACTS[t.a], o = objById(t.obj);
    if (a.open) { r.act = null; openScreen(a.open, s); return; }
    if (a.baby && !canBaby(s)) { r.act = null; return; }
    if (a.cost) G.money -= a.cost;
    if (a.daily) G.daily[a.daily] = day();
    if (a.petfood) G.pets.forEach(p => p.hunger = 100);
    t.dur = a.dur; t.fx = a.fx; t.pose = a.pose;
    if (a.baby) { const mate = partnerOf(s); const mr = rt(mate.id); mr.queue = []; mr.act = {type:'obj',a:'nap',obj:o.id,started:true,done:0,dur:a.dur,fx:a.fx,pose:'lie',slot:1}; mr.path = []; mr.x = r.x; mr.y = r.y; t.love = mr.act.love = true; converse(s.id, mate.id, rnd(BABY_TALK)); }
    if (a.pose && !a.baby) t.slot = t.slot || walkers().filter(p => p.id!==s.id && rt(p.id).act?.obj === o.id).length;
  } else if (t.type === 'social') {
    const a = SOCIAL[t.a], p = pos(t.who);
    if (!p || Math.abs(p.x-r.x)+Math.abs(p.y-r.y) > 2.5) { r.act = null; return; }
    if (a.cost) { if (G.money < a.cost) { r.act = null; return toast('Hediye için paran yetmiyor'); } G.money -= a.cost; }
    t.dur = a.dur; t.fx = a.fx; r.flip = (p.x-p.y) < (r.x-r.y); p.flip = !r.flip; p.busy = performance.now() + 4000; p.path = [];
    const other = G.sims.find(m => m.id === t.who);
    converse(s.id, t.who, rnd(t.a === 'deep' ? DEEP : t.a === 'praise' && isCouple(s,other) ? FLIRTY : a.lines));
  } else if (t.type === 'baby') {
    const a = BABY_ACTS[t.a]; if (a.cost) G.money -= a.cost; t.dur = a.dur; t.fx = {social:10,fun:8};
    converse(s.id, t.who, rnd(BABY_LINES[t.a]));
  } else {
    t.dur = t.a === 'walkdog' ? 60 : 15; t.fx = t.a === 'walkdog' ? {fun:30,social:10,energy:-10} : {fun:20,social:14};
  }
}

function finish(s, r) {
  const t = r.act; r.act = null;
  const stat = k => G.stats[k] = (G.stats[k]||0) + 1;
  if (t.type === 'obj') {
    const a = ACTS[t.a]; stat(t.a);
    if (a.skill) addSkill(s, ...a.skill);
    if (a.harvest) { const o = objById(t.obj); if (o) o.ready = G.t + 1440; G.money += a.harvest; toast(`Hasat satıldı: +${a.harvest}💰 🌷`); sfx('coin'); }
    if (a.earn) { const v = Math.round(a.earn[0] * (1 + level(s,a.earn[1])*.35)); G.money += v; toast(`${s.name} ${v} 💰 kazandı`); }
    if (a.feast) { walkers().forEach(p => { p.needs.hunger = 100; p.needs.social = clamp(p.needs.social+30); say(p.id,'😋'); }); G.love = clamp(G.love+4); toast('Aile sofrası harikaydı!'); }
    if (a.baby) tryBaby(s);
    if (t.a === 'gift') { const v = 10 + (Math.random()*50|0); G.money += v; toast(`Pakedin içinden ${v} 💰 çıktı!`); }
    if (t.a === 'fountain') toast(rnd(['Dileğin gökyüzüne uçtu ✨','Güzel şeyler yolda 🍀','Aşk kapıda ❤️']));
  } else if (t.type === 'social') {
    stat(t.a); if (t.a === 'kiss' || t.a === 'hug') sfx('love');
    const a = SOCIAL[t.a], fam = G.sims.find(m => m.id === t.who), npc = visitors.find(v => v.id === t.who);
    let gain = a.rel * (1 + level(s,'charisma')*.12) * (s.trait === 'Sosyal' ? 1.25 : 1);
    if (fam) {
      for (const [k,v] of Object.entries(a.fx)) fam.needs[k] = clamp(fam.needs[k]+v);
      if (t.a === 'deep') s.needs.social = 100;
      if (isCouple(s,fam)) G.love = clamp(G.love + a.rel*.55*(s.trait==='Romantik'?1.5:1));
      if (a.teach) addSkill(fam,'logic',40);
    } else if (npc) {
      if (npc.def.likes === t.a) gain *= 1.5;
      const before = G.rel[npc.def.id] || 0; G.rel[npc.def.id] = clamp(before+gain);
      if (before < 40 && G.rel[npc.def.id] >= 40) toast(`${npc.def.name} artık arkadaşın! 🎉`);
      addSkill(s,'charisma',5);
    }
  } else if (t.type === 'baby') {
    const b = G.sims.find(m => m.id === t.who), a = BABY_ACTS[t.a];
    if (b) { for (const [k,v] of Object.entries(a.fx)) b.needs[k] = clamp(b.needs[k]+v); }
  } else {
    const p = G.pets.find(m => m.id === t.pet);
    if (p) { p.love = clamp(p.love + (s.trait==='Hayvansever'?16:8)); say(s.id, p.type==='dog'?'🐶❤️':'🐱❤️'); }
  }
  save();
}

const level = (s,k) => Math.min(10, Math.floor(s.skills[k]/100));
function addSkill(s, k, v) {
  const before = level(s,k); s.skills[k] = Math.min(1000, s.skills[k]+v);
  if (level(s,k) > before) toast(`${s.name}: ${SKILLS[k]} seviyesi ${level(s,k)} oldu!`);
}

// ───── Bebek ─────
const partnerOf = s => G.sims.find(m => isCouple(s,m));
function canBaby(s) {
  const mate = partnerOf(s);
  const why = !mate || !present(mate) || !home() ? 'Bunun için ikiniz de evde olmalısınız' : G.preg ? 'Zaten bebek bekliyorsunuz 🤰' :
    G.sims.length >= 6 ? 'Evde yeterince kişi var' : G.sims.some(m => m.age==='baby') ? 'Önce bebeğiniz biraz büyüsün' : '';
  if (why) toast(why);
  return !why;
}
function tryBaby(s) {
  const mom = [s, partnerOf(s)].find(p => p && p.look.g === 'k');
  G.preg = {start:G.t, due:G.t + 1440*9, who:mom ? mom.id : 0};
  converse(s.id, partnerOf(s).id, ['Galiba bir bebeğimiz olacak...', 'İnanmıyorum! Çok mutluyum 🥹']);
  openScreen('pregnant', mom);
}
const pregDay = () => G.preg ? Math.min(9, Math.floor((G.t - G.preg.start)/1440)) : 0;
function birth() {
  const preg = G.preg; G.preg = null;
  if (!G.objects.some(o => o.k === 'crib')) {
    const was = G.loc; G.loc = 'home';
    let [x,y] = [4,0]; for (let j=0;j<G.size;j++) for (let i=0;i<G.size;i++) if (fits('crib',i,j,0)) { [x,y] = [i,j]; j = G.size; break; }
    G.objects.push({id:++uid,k:'crib',x,y,r:0}); G.loc = was; toast('Komşular beşik hediye etti 🎁');
  }
  const [a,b] = G.couple.map(id => G.sims.find(s => s.id === id)), mix = () => Math.random() < .5 ? a.look : (b||a).look;
  const g = preg?.g || (Math.random() < .5 ? 'k' : 'e');
  const look = {g, skin:mix().skin, hair:g==='k'?2:5, hairColor:mix().hairColor, eye:mix().eye, brow:0, lips:0, beard:0, glasses:0, freckles:0, body:1,
    top:0, topColor:g==='k'?3:6, bottom:0, bottomColor:g==='k'?11:5, shoes:0, hat:0};
  const baby = newSim(g==='k'?'Defne':'Ege', look, rnd(Object.keys(TRAITS)), 'baby');
  baby.born = 1; baby.bornDay = day(); baby.nextB = day() + 7; baby.grow = G.t + 1440*3; G.sims.push(baby); G.stats.births = (G.stats.births||0)+1;
  openScreen('birth', baby);
}

// ───── Zaman ─────
const day = () => Math.floor(G.t/1440);
const clockText = () => `Gün ${day()}  ${String(Math.floor(G.t/60)%24).padStart(2,'0')}:${String(Math.floor(G.t%60/10)*10).padStart(2,'0')}`;
function fast() {
  const w = G.sims.filter(s => s.age !== 'baby');
  return w.every(s => s.away || rt(s.id).act?.a === 'sleep' && rt(s.id).act.started);
}
function passNeeds(s, hours) {
  const mod = {fun:s.trait==='Neşeli'?.7:1, hygiene:s.trait==='Titiz'?.65:1};
  const asleep = rt(s.id).act?.pose === 'lie' && rt(s.id).act.started;
  for (const [k,[, , rate]] of Object.entries(NEEDS)) {
    let v = rate * (mod[k]||1) * (asleep ? (k==='energy'?0:.4) : 1);
    if (s.age === 'baby') v *= .8;
    s.needs[k] = clamp(s.needs[k] - v*hours);
  }
}

function tickPerson(s, dt, mins) {
  const r = rt(s.id);
  if (r.x === null) { [r.x,r.y] = freeTile(); }
  if (!r.act && r.queue.length) startTask(s, r);
  const t = r.act;
  if (t && !t.started) {
    if (r.path.length) moveAlong(r, dt, 3.4 * Math.min(G.speed,3));
    if (!r.path.length) begin(s, r);
  } else if (t) {
    const step = Math.min(mins, t.dur - t.done); t.done += step;
    for (const [k,v] of Object.entries(t.fx||{})) {
      let boost = 1;
      if (t.a === 'sleep' && k === 'energy') boost = (OBJECTS[objById(t.obj)?.k]?.boost || 1) * (s.trait==='Uykucu'?1.3:1);
      s.needs[k] = clamp(s.needs[k] + v*boost*step/(t.dur||1));
    }
    if (t.done >= t.dur || (t.type==='obj' && ACTS[t.a].until && s.needs[ACTS[t.a].until] >= 100)) finish(s, r);
  }
  // kazalar
  if (s.needs.bladder <= 0) { s.needs.bladder = 100; s.needs.hygiene = clamp(s.needs.hygiene-50); say(s.id,'😳'); toast(`${s.name} tuvalete yetişemedi!`); }
  if (s.needs.energy <= 0 && !(r.act && r.act.pose==='lie')) { r.act = {type:'walk',started:true,done:0,dur:180,fx:{energy:35},pose:'lie',a:'faint'}; r.queue = []; toast(`${s.name} yorgunluktan bayıldı 😵`); }
  if (!r.act && !r.queue.length) { r.idle += dt; if (r.idle > (s.id === selected().id ? 6 : 2.5) && !(r.busy > performance.now())) { r.idle = 0; if (G.auto) autonomy(s); } } else r.idle = 0;
}

function autonomy(s) {
  const baby = G.sims.find(m => m.age==='baby');
  if (baby && home() && s.age === 'adult') {
    const need = {hunger:'feed',hygiene:'diaper',fun:'love',energy:'lull'};
    const k = Object.keys(need).find(k => baby.needs[k] < 45);
    if (k && !walkers().some(p => rt(p.id).act?.type==='baby')) return order(s, {type:'baby',a:need[k],who:baby.id}, true);
  }
  const low = Object.entries(s.needs).sort((a,b)=>a[1]-b[1])[0];
  if (low[1] > 55) {
    if (Math.random() < .3) { const [x,y] = freeTile(); order(s,{type:'walk',x,y},true); }
    return;
  }
  const want = low[0];
  if (want === 'social') {
    const others = [...walkers().filter(p=>p.id!==s.id), ...visitors];
    if (others.length) {
      const who = rnd(others), couple = isCouple(s, G.sims.find(m => m.id === who.id));
      return order(s, {type:'social', a:rnd(couple ? ['chat','joke','deep'] : ['chat','joke']), who:who.id}, true);
    }
  }
  const options = [];
  for (const o of lot().objs) for (const id of OBJECTS[o.k].acts) {
    const a = ACTS[id], gain = a.fx[want] || 0;
    if (gain <= 0 || a.open || a.baby || a.daily || a.earn || (a.cost||0) > G.money || (a.cost||0) > 20) continue;
    if (id==='nap' && want==='energy' && s.needs.energy < 35) continue;
    options.push({gain, t:{type:'obj',a:id,obj:o.id}});
  }
  if (options.length) { options.sort((a,b)=>b.gain-a.gain); order(s, rnd(options.slice(0,2)).t, true); }
  else if (want === 'bladder' && !home()) s.needs.bladder = 90;
}

function moveAlong(r, dt, speed) {
  let left = speed*dt;
  while (left > 0 && r.path.length) {
    const [tx,ty] = r.path[0], dx = tx-r.x, dy = ty-r.y, d = Math.hypot(dx,dy);
    if (Math.abs(dx-dy) > .01) r.flip = dx - dy < 0;
    if (d <= left) { r.x = tx; r.y = ty; r.path.shift(); left -= d; }
    else { r.x += dx/d*left; r.y += dy/d*left; left = 0; }
  }
}
function wander(p, dt, speed, chance) {
  if (p.busy > performance.now()) return;
  if (p.path.length) return moveAlong(p, dt, speed);
  p.wait = (p.wait||0) - dt;
  if (p.wait <= 0) { p.wait = 3 + Math.random()*chance; const [x,y] = freeTile(); p.path = path([p.x,p.y], [[x,y]]) || []; }
}

let questTimer = 0, saveTimer = 0;
function tick(dt) {
  if (!G || paused) return;
  const mult = G.speed * (fast() ? 8 : 1);
  const mins = dt * 1.6 * mult;
  const oldDay = day();
  G.t += mins;
  for (const s of G.sims) {
    if (s.away) {
      s.needs.energy = clamp(s.needs.energy - mins/60*5); s.needs.hunger = clamp(s.needs.hunger - mins/60*2);
      if (G.t >= s.away) comeBack(s);
      continue;
    }
    passNeeds(s, mins/60);
    if (s.age === 'baby') { if (s.needs.hunger < 15 || s.needs.hygiene < 10) { if (Math.random() < dt*.3) toast(`${s.name} ağlıyor 😭 İlgilenmen lazım`); } }
    else tickPerson(s, dt * Math.min(mult,6)/Math.max(1,Math.min(G.speed,3)) , mins);
    if (s.grow && G.t >= s.grow) growUp(s);
  }
  maybeMorning();
  for (const p of G.pets) {
    p.hunger = clamp(p.hunger - mins/60*2.5); p.love = clamp(p.love - mins/60*.5);
    if (home()) wander(pets[p.id] || (pets[p.id] = {x:1,y:1,path:[]}), dt, 2.2, 6);
    if (p.hunger < 20 && Math.random() < dt*.1) toast(`${p.name} acıktı, mama kabını doldur 🥣`);
  }
  for (const v of visitors) wander(v, dt, 1.6, 7);
  if (visitors.some(v => v.until && v.until < G.t)) { toast('Misafirin evine döndü 👋'); visitors = visitors.filter(v => !v.until || v.until >= G.t); }
  if (G.preg && G.t >= G.preg.due && !paused) birth();
  if (day() !== oldDay) newDay();
  if ((questTimer += dt) > 1) { questTimer = 0; checkQuest(); wishTick(); lifeTick(); if (!paused) showNews(); if (!paused) checkDates(); }
  if ((saveTimer += dt) > 5) { saveTimer = 0; save(); }
}
function newDay() {
  if (day() >= G.billDay) {
    G.billDay = day() + 7;
    const bill = Math.min(G.money, 40 + G.objects.length*3);
    G.money -= bill; toast(`📬 Haftalık faturalar ödendi: ${bill} 💰`);
  }
}
function checkQuest() {
  const q = QUESTS[G.quest];
  if (q && q.test(G)) { G.quest++; G.money += q.reward; toast(`🎯 Hedef tamam: ${q.t}  (+${q.reward} 💰)`); sfx('win'); save(); }
}
function growUp(s) {
  if (s.age === 'baby') { s.age = 'child'; s.grow = G.t + 1440*6; news('🎂 '+s.name+' büyüdü!', 'Artık yürüyor, konuşuyor. Her sabah okula gidecek 🎒 Onunla oynayıp ders çalıştırabilirsiniz.'); if (home()) { const r = rt(s.id); [r.x,r.y] = freeTile(); } }
  else if (s.age === 'child') { s.age = 'teen'; s.grow = G.t + 1440*10; news('🎂 '+s.name+' artık genç!', 'Boyu uzadı. Okula devam ediyor, evde size yardım edebilir.'); }
  else { s.age = 'adult'; s.grow = 0; news('🎓 '+s.name+' yetişkin oldu!', 'Artık İş sekmesinden bir meslek seçebilir. Onu siz büyüttünüz ❤️'); }
}

// ───── İş ─────
function goWork(s, bonus=0) {
  const j = JOBS[s.job.id];
  const m = .6 + mood(s)/180;
  s.pay = Math.round(j.base * (1 + s.job.level*.55) * m * (1+bonus) * (s.trait==='Çalışkan'?1.15:1));
  s.job.lastDay = day(); s.job.xp += Math.round(20*m + bonus*30);
  s.away = G.t + 180;
  Object.assign(rt(s.id), {act:null, queue:[], path:[]});
  toast(`${s.name} işe gitti ${j.e}`);
  if (G.sims[G.sel].away) { const i = G.sims.findIndex(x => !x.away && x.age!=='baby'); if (i >= 0) G.sel = i; }
}
function comeBack(s) {
  s.away = 0;
  const r = rt(s.id); [r.x,r.y] = freeTile(); r.queue = []; r.act = null;
  if (s.school) { s.school = false; addSkill(s,'logic',40); toast(`${s.name} okuldan döndü 🎒`); return save(); }
  if (!s.pay) return;
  G.money += s.pay; G.stats.work = (G.stats.work||0)+1;
  toast(`${s.name} eve döndü: +${s.pay} 💰`); s.pay = 0;
  const job = s.job, j = JOBS[job.id], need = (job.level+1)*60;
  if (job.level < 4 && job.xp >= need) {
    if (level(s,j.skill) >= job.level+1) { job.level++; job.xp = 0; G.stats.promo = (G.stats.promo||0)+1; toast(`🎉 Terfi! ${s.name} artık ${j.titles[job.level]}`); }
    else toast(`Terfi için ${SKILLS[j.skill]} ${job.level+1}. seviye gerekli`);
  }
  save();
}

// ───── Mahalle ─────
const makeVisitor = (def, until) => { const [x,y] = freeTile(); return {id:'npc_'+def.id, def, x, y, path:[], wait:1, flip:false, until}; };
function travel(loc) {
  if (G.loc === loc) return;
  G.loc = loc; visitors = [];
  if (loc === 'park' || loc === 'cafe') visitors = [...NPCS].sort(() => Math.random()-.5).slice(0,3).map(d => makeVisitor(d));
  if (loc === 'park' || loc === 'cafe') G.stats[loc] = (G.stats[loc]||0)+1;
  G.t += 30; placeSims(); fitCamera(); save();
}
function invite(def) {
  if (!home()) return toast('Davet için evde olmalısın');
  if (visitors.some(v => v.def.id === def.id)) return toast(`${def.name} zaten burada`);
  visitors.push(makeVisitor(def, G.t+240)); toast(`${def.name} sana geldi 🚪`);
}
function adopt(type, color, name) {
  const price = type === 'dog' ? 200 : 150;
  if (G.money < price) return toast('Yeterli paran yok'), false;
  if (G.pets.length >= 3) return toast('En fazla 3 hayvan sahiplenebilirsin'), false;
  G.money -= price;
  const p = {id:++uid, type, color, name, hunger:80, love:40};
  G.pets.push(p); const [x,y] = freeTile(); pets[p.id] = {x,y,path:[],wait:1};
  toast(`${name} artık ailenizde! ${type==='dog'?'🐶':'🐱'}`); save(); return true;
}
