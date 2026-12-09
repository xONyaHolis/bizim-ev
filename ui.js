'use strict';
const $ = id => document.getElementById(id);
const cv = $('world'), cx = cv.getContext('2d');
const cam = {x:0, y:0, z:1};
let build = null, now = 0, toastQ = [], toastBusy = false;

function toast(msg) {
  if (toastQ.includes(msg) || $('toast').textContent === msg && toastBusy) return;
  toastQ.push(msg); if (toastQ.length > 3) toastQ.shift();
  if (!toastBusy) nextToast();
}
function nextToast() {
  const m = toastQ.shift(); if (!m) { toastBusy = false; return; }
  toastBusy = true; $('toast').textContent = m; $('toast').className = 'show';
  setTimeout(() => { $('toast').className = ''; setTimeout(nextToast, 250); }, 2200);
}

// ───── Kamera ve çizim ─────
let closeUp = false;
function fitCamera(close=false) {
  const n = lot().n, w = cv.clientWidth, h = cv.clientHeight;
  closeUp = close;
  cam.z = Math.min(w / (n*TW*.72), h / (n*TH + 150));
  cam.x = 0; cam.y = n*TH/2 - 45;
  if (!close) return;
  const r = rt(selected().id); cam.z = Math.max(cam.z, w/600);
  if (r.x !== null) { const [px,py] = iso(r.x+.5, r.y+.5); cam.x = px; cam.y = py-40; }
}
const toScreen = (wx,wy) => [(wx-cam.x)*cam.z + cv.clientWidth/2, (wy-cam.y)*cam.z + cv.clientHeight/2];
const toWorld = (sx,sy) => [(sx-cv.clientWidth/2)/cam.z + cam.x, (sy-cv.clientHeight/2)/cam.z + cam.y];
function tileAt(sx,sy) {
  const [wx,wy] = toWorld(sx,sy);
  return [Math.floor(wy/TH + wx/TW), Math.floor(wy/TH - wx/TW)];
}

function drawRoom(L) {
  const n = L.n, H = 3;
  if (!L.outdoor) {
    poly(cx, [iso(0,0,H), iso(n,0,H), iso(n,0), iso(0,0)], shade(L.wall,.92));
    poly(cx, [iso(0,0,H), iso(0,n,H), iso(0,n), iso(0,0)], L.wall);
    const night = Math.floor(G.t/60)%24, dark = night >= 18 || night < 7;
    for (const i of [1.5, n-2.5]) {          // pencereler ve kapı
      poly(cx, [iso(i,0,2.3), iso(i+1.2,0,2.3), iso(i+1.2,0,1), iso(i,0,1)], '#f6efe2');
      poly(cx, [iso(i+.1,0,2.2), iso(i+1.1,0,2.2), iso(i+1.1,0,1.1), iso(i+.1,0,1.1)], dark?'#1b2a52':'#9fd8ff');
      for (let s=0;s<5;s++) { const [px,py] = iso(i+.2+(s*.23)%.9, 0, 2.15-((now*.3+s*.37)%1)); circle(cx,px,py,1.4,'#fff'); }
    }
    for (const j of [1.2, n-2.8]) {
      poly(cx, [iso(0,j,2.3), iso(0,j+1.2,2.3), iso(0,j+1.2,1), iso(0,j,1)], '#f6efe2');
      poly(cx, [iso(0,j+.1,2.2), iso(0,j+1.1,2.2), iso(0,j+1.1,1.1), iso(0,j+.1,1.1)], dark?'#1b2a52':'#9fd8ff');
    }
    line(cx, [iso(0,0,H), iso(n,0,H)], '#fff8', 3); line(cx, [iso(0,0,H), iso(0,n,H)], '#fff8', 3);
  }
  for (let i=0;i<n;i++) for (let j=0;j<n;j++)
    poly(cx, [iso(i,j), iso(i+1,j), iso(i+1,j+1), iso(i,j+1)], shade(home() ? G.floors[roomOf(i,j)] : L.floor, (i+j)%2 ? 1 : .94));
  poly(cx, [iso(0,n), iso(n,n), iso(n,n,-.35), iso(0,n,-.35)], shade(L.floor,.6));
  poly(cx, [iso(n,0), iso(n,n), iso(n,n,-.35), iso(n,0,-.35)], shade(L.floor,.45));
}

// Arkadan öne sırala: ekranda yatayda çakışanlardan arkadaki önce çizilir
function sortItems(items) {
  const behind = (a,b) => a.x+a.w <= b.x+.002 || a.y+a.d <= b.y+.002;
  const span = a => [a.x-a.y-a.d-.2, a.x+a.w-a.y+.2];
  items.sort((a,b) => a.x+a.y+(a.w+a.d)/2 - (b.x+b.y+(b.w+b.d)/2));
  const out = [], seen = new Set();
  const visit = it => {
    if (seen.has(it)) return; seen.add(it);
    const [l,r] = span(it);
    for (const o of items) { if (o === it || seen.has(o)) continue; const [ol,or] = span(o); if (ol < r && l < or && behind(o,it) && !behind(it,o)) visit(o); }
    out.push(it);
  };
  items.forEach(visit);
  return out;
}

// Bir eşyayı kullanan kişi nerede, nasıl çizilir
function userPose(o, act) {
  const def = OBJECTS[o.k]; let [sx,sy,sz] = def.seat || [.5,.5,0];
  const cap = def.cap || 1, off = cap > 1 ? ((act.slot||0) - (cap-1)/2) * .8 : 0;
  sx += off; if (o.r) [sx,sy] = [sy,sx];
  return iso(o.x+sx, o.y+sy, sz);
}
// Balonlar ekran ölçüsünde çizilir ki yakınlaştırmadan bağımsız okunsun
function drawBubble(wx,wy,text) {
  const [sx,sy] = toScreen(wx,wy), W = cv.clientWidth;
  cx.font = '600 13px system-ui';
  const lines = [''];
  for (const word of text.split(' ')) { const i = lines.length-1, t = lines[i] ? lines[i]+' '+word : word; if (cx.measureText(t).width > 170 && lines[i]) lines.push(word); else lines[i] = t; }
  const w = Math.max(...lines.map(l => cx.measureText(l).width)) + 18, h = lines.length*16 + 10;
  const x = clamp(sx, w/2+4, W-w/2-4), y = Math.max(h+4, sy);
  cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect ? cx.roundRect(x-w/2,y-h,w,h,12) : cx.rect(x-w/2,y-h,w,h); cx.fill();
  poly(cx, [[x-5,y-1],[x+5,y-1],[clamp(sx,x-w/2+10,x+w/2-10),y+6]], '#fff');
  cx.fillStyle = '#243b55'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  lines.forEach((l,i) => cx.fillText(l, x, y-h+13+i*16));
}
function progress(x,y,p) { cx.fillStyle = '#0008'; cx.fillRect(x-17,y,34,5); cx.fillStyle = '#7dffa0'; cx.fillRect(x-16,y+1,32*clamp(p,0,1),3); }

function render() {
  if (!G) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w*dpr) || cv.height !== Math.round(h*dpr)) { cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); }
  cx.setTransform(1,0,0,1,0,0);
  const hour = G.t/60%24, sky = hour >= 7 && hour < 17 ? '#8fc4ea' : hour >= 17 && hour < 20 || hour >= 5 && hour < 7 ? '#c9819a' : '#16213f';
  cx.fillStyle = sky; cx.fillRect(0,0,cv.width,cv.height);
  cx.setTransform(dpr*cam.z, 0, 0, dpr*cam.z, dpr*(w/2 - cam.x*cam.z), dpr*(h/2 - cam.y*cam.z));
  const L = lot(); drawRoom(L);
  if (home()) for (const [k,x,y] of [['yatak',4,4.5],['mutfak',14,4.5],['salon',12,10],['banyo',3,9.5],['hobi',3,15]]) {
    const [px,py] = iso(x,y); cx.font = '700 13px system-ui'; cx.textAlign = 'center'; cx.fillStyle = '#00000040'; cx.fillText(ROOM_NAMES[k], px, py);
  }

  const using = new Map(), bubbles = [], items = [], sel = selected();
  for (const s of walkers()) { const a = rt(s.id).act; if (a && a.started && a.pose && a.obj !== undefined) { if (!using.has(a.obj)) using.set(a.obj, []); using.get(a.obj).push(s); } }
  const person = (s, px, py, o) => {
    drawSim(cx, s.look, px, py, .78, {age:s.age, belly:G.preg && G.preg.who === s.id ? clamp((G.t-G.preg.start)/(G.preg.due-G.preg.start),.08,1) : 0, t:now+s.id%7, sad:mood(s)<35, ...o});
    const top = py - 88*(CHILD[s.age]||1) - 8, r = rt(s.id);
    const line_ = speech(s.id);
    if (line_) bubbles.push([px, top-6, line_]);
    else if (r.act?.pose === 'lie' && r.act.started) bubbles.push([px+16, top+22, 'Zz']);
    if (s.id === sel.id) { const by = top - 10 + Math.sin(now*4)*3; poly(cx, [[px,by-9],[px+7,by],[px,by+9],[px-7,by]], mood(s)>60?'#4ee06a':mood(s)>35?'#ffd166':'#ff5a5a'); }
    if (r.act?.started && r.act.dur) progress(px, py+5, r.act.done/r.act.dur);
  };
  for (const o of L.objs) {
    if (build && build.id === o.id) continue;
    const [ow,od] = dim(o);
    const draw = () => {
      drawObject(cx, o.k, o.x, o.y, o.r, now, G.loc==='home' ? G.deco : cafeDeco);
      for (const s of using.get(o.id) || []) {
        const a = rt(s.id).act, [px,py] = userPose(o,a);
        if (a.pose === 'lie') person(s, px, py+4, {head:true, closed:true});
        else person(s, px, py + (a.pose==='sit'?12:2), {sit:a.pose==='sit', noShadow:true});
        if (a.pose === 'lie') { const [qx,qy] = iso(o.x+(o.r?1.25:ow/2), o.y+(o.r?od/2:1.25), .55); oval(cx,qx+(OBJECTS[o.k].cap>1?(a.slot?18:-18):0),qy,17,9,'#ffffff2a'); }
        if (a.a === 'shower') for (let i=0;i<10;i++) circle(cx, px-14+(i*9)%28, py-80+((now*90+i*23)%75), 1.8, '#9fd8ff');
      }
      if (o.k === 'crib') G.sims.filter(s=>s.age==='baby').slice(0,1).forEach(b => { const [px,py] = iso(o.x+.5,o.y+.5,.35); person(b, px, py+8, {head:true, closed:b.needs.energy<30}); if (b.needs.hunger<25||b.needs.hygiene<20) bubbles.push([px,py-42,'Ingaa! 😭']); });
    };
    if (OBJECTS[o.k].flat) { draw(); continue; }
    items.push({x:o.x, y:o.y, w:ow, d:od, draw});
  }
  if (home()) for (const wl of WALL_SEGS) items.push({x:wl.x, y:wl.y, w:wl.h?1:.001, d:wl.h?.001:1, draw:() => {
    if (wl.h) box(cx, wl.x, wl.y-.05, 0, 1, .1, .8, G.wall); else box(cx, wl.x-.05, wl.y, 0, .1, 1, .8, G.wall);
  }});
  for (const s of walkers()) {
    const r = rt(s.id), a = r.act;
    if (r.x === null || a && a.started && a.pose && a.obj !== undefined) continue;
    items.push({x:r.x+.3, y:r.y+.3, w:.4, d:.4, draw:() => {
      const [px,py] = iso(r.x+.5, r.y+.5);
      if (a?.pose === 'lie' && a.started) { cx.save(); cx.translate(px,py-8); cx.rotate(-1.45); person(s,0,24,{closed:true,noShadow:true}); cx.restore(); }
      else person(s, px, py, {walk:r.path.length>0, flip:r.flip, wave:a?.started && (a.type==='social'||a.a==='dance'||a.a==='mirror')});
    }});
  }
  for (const v of visitors) items.push({x:v.x+.3, y:v.y+.3, w:.4, d:.4, draw:() => {
    const [px,py] = iso(v.x+.5, v.y+.5);
    drawSim(cx, fullLook(v.def.look), px, py, .78, {t:now+v.def.name.length, walk:v.path.length>0 && !(v.busy>performance.now()), flip:v.flip});
    bubbles.push([px, py-84, speech(v.id) || v.def.name]);
  }});
  if (home()) for (const p of G.pets) {
    const m = pets[p.id]; if (!m) continue;
    items.push({x:m.x+.3, y:m.y+.3, w:.4, d:.4, draw:() => { const [px,py] = iso(m.x+.5,m.y+.5); drawPet(cx,p,px,py,now,m.path.length>0,m.flip); if (p.hunger<25) bubbles.push([px,py-40,'🥣?']); }});
  }
  sortItems(items).forEach(i => i.draw());

  if (build) {
    const [bw,bd] = dim(build), ok = fits(build.k, build.x, build.y, build.r, build.id);
    poly(cx, [iso(build.x,build.y), iso(build.x+bw,build.y), iso(build.x+bw,build.y+bd), iso(build.x,build.y+bd)], ok?'#4ee06a88':'#ff4a4a88');
    cx.globalAlpha = .8; drawObject(cx, build.k, build.x, build.y, build.r, now, G.deco); cx.globalAlpha = 1;
  }
  cx.setTransform(dpr,0,0,dpr,0,0);
  bubbles.forEach(b => drawBubble(...b));
}
const cafeDeco = [['star',0,-180],['red',-18,-60],['gold',14,-80],['blue',-8,-100],['pink',20,-45],['light',0,-130],['lightc',-26,-30],['lightc',10,-112]].map(([k,x,y])=>({k,x,y}));
const fullLook = l => Object.assign({g:'k',skin:1,hair:0,hairColor:1,eye:1,brow:1,lips:l.g==='e'?0:1,beard:0,glasses:0,freckles:0,body:1,top:0,topColor:2,bottom:0,bottomColor:0,shoes:0,hat:0}, l);

// ───── Üst bilgi ─────
let hudKey = '';
function hud() {
  if (!G) return;
  $('money').textContent = Math.floor(G.money);
  $('clock').textContent = (fast() ? '⏩ ' : '') + clockText() + (G.preg ? ` 🤰${pregDay()}/9` : '');
  $('speed').textContent = G.speed === 0 ? '⏸️' : G.speed === 1 ? '▶️ 1x' : '⏩ 3x';
  const s = selected();
  const key = G.sims.map(m => m.id+m.age+m.away+JSON.stringify(m.look)).join() + G.sel;
  if (key !== hudKey) {
    hudKey = key; $('family').innerHTML = '';
    G.sims.forEach((m,i) => {
      const b = document.createElement('button'); b.className = i===G.sel?'on':''; b.dataset.i = i; b.setAttribute('aria-label', m.name);
      const c = document.createElement('canvas'); c.width = c.height = 76; const g = c.getContext('2d');
      drawSim(g, m.look, 38, 140, 1.65, {noShadow:true, t:1}); if (m.away) { g.fillStyle = '#243b55aa'; g.fillRect(0,0,76,76); emoji(g,'💼',38,40,32); }
      b.append(c, document.createElement('i')); $('family').appendChild(b);
    });
  }
  [...$('family').children].forEach((b,i) => { const m = mood(G.sims[i]); b.lastChild.style.background = m>60?'#4ee06a':m>35?'#ffd166':'#ff5a5a'; });
  $('needs').innerHTML = Object.entries(NEEDS).map(([k,[e,n]]) => { const v = s.needs[k]; return `<div class="need" title="${n}">${e}<div class="bar"><i style="width:${v}%;background:${v>55?'#4ee06a':v>25?'#ffd166':'#ff5a5a'}"></i></div></div>`; }).join('');
  const r = rt(s.id), tasks = [r.act, ...r.queue].filter(t => t && t.a !== 'faint');
  const html = tasks.map((t,i) => `<button data-i="${i}">${taskName(t)} ✕</button>`).join('') + (s.away ? '<button>💼 İşte</button>' : '');
  if ($('task').dataset.h !== html) { $('task').innerHTML = html; $('task').dataset.h = html; }
}
$('family').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, m = G.sims[i];
  if (m.age === 'baby') return babyMenu(m);
  if (G.sel === i && !m.away) return fitCamera(true);
  G.sel = i; hud();
};
$('task').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.i !== undefined) { cancel(selected(), +b.dataset.i); hud(); } };
$('speed').onclick = () => { G.speed = G.speed === 1 ? 3 : G.speed === 3 ? 0 : 1; hud(); };
document.querySelector('.zoom').onclick = e => { const z = e.target.dataset.z; if (z === undefined) return; +z ? cam.z = clamp(cam.z*z, .2, 3) : fitCamera(!closeUp); };

// ───── Dokunma ─────
const ptr = new Map(); let gesture = null;
const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX-r.left, e.clientY-r.top]; };
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, local(e)); closeMenu();
  gesture = {start:local(e), last:local(e), moved:false, dist:0};
});
cv.addEventListener('pointermove', e => {
  if (!ptr.has(e.pointerId) || !gesture) return;
  const p = local(e); ptr.set(e.pointerId, p);
  if (ptr.size === 2) {
    const [a,b] = [...ptr.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]);
    if (gesture.dist) cam.z = clamp(cam.z * d/gesture.dist, .2, 3);
    gesture.dist = d; gesture.moved = true; return;
  }
  if (Math.hypot(p[0]-gesture.start[0], p[1]-gesture.start[1]) > 8) gesture.moved = true;
  if (gesture.moved) {
    if (build) { moveBuild(p); } else { cam.x -= (p[0]-gesture.last[0])/cam.z; cam.y -= (p[1]-gesture.last[1])/cam.z; }
    gesture.last = p;
  }
});
const up = e => {
  if (!ptr.delete(e.pointerId) || !gesture || ptr.size) return;
  if (!gesture.moved && e.type === 'pointerup') build ? moveBuild(local(e)) : tap(local(e));
  gesture = null;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

function tap([sx,sy]) {
  const [wx,wy] = toWorld(sx,sy);
  const near = (x,y,h) => Math.abs(wx-x) < 19 && wy > y-h && wy < y+8;
  const s = selected();
  for (const m of walkers()) {
    const r = rt(m.id); if (r.x === null) continue;
    let [px,py] = iso(r.x+.5, r.y+.5);
    if (r.act?.pose && r.act.started && r.act.obj !== undefined) { const o = objById(r.act.obj); if (o) [px,py] = userPose(o, r.act); }
    if (near(px,py,70*(CHILD[m.age]||1))) {
      if (m.id === s.id) return selfMenu(m, sx, sy);
      return socialMenu(m.id, m.name, sx, sy, m);
    }
  }
  for (const v of visitors) { const [px,py] = iso(v.x+.5,v.y+.5); if (near(px,py,70)) return socialMenu(v.id, v.def.name, sx, sy); }
  if (home()) for (const p of G.pets) { const m = pets[p.id]; if (!m) continue; const [px,py] = iso(m.x+.5,m.y+.5); if (near(px,py,40)) return petMenu(p, sx, sy); }
  // eşyalar: yüksek olanlara da dokunulabilsin diye yukarıdan aşağı tara
  const hits = [];
  for (const o of lot().objs) {
    const [w,d] = dim(o), def = OBJECTS[o.k];
    const hgt = /tree/.test(def.art||'') ? 5 : def.art ? 2 : Math.max(.2, ...def.boxes.map(b => b[2]+b[5]));
    for (let z=0; z<=hgt; z+=.25) {
      const tx = Math.floor((wy+z*ZH)/TH + wx/TW), ty = Math.floor((wy+z*ZH)/TH - wx/TW);
      if (tx>=o.x && tx<o.x+w && ty>=o.y && ty<o.y+d) { hits.push(o); break; }
    }
  }
  hits.sort((a,b) => (!!OBJECTS[a.k].flat - !!OBJECTS[b.k].flat) || (b.x+b.y) - (a.x+a.y));
  if (hits.length) return objectMenu(hits[0], sx, sy);
  const [tx,ty] = tileAt(sx,sy), n = lot().n;
  if (tx>=0 && ty>=0 && tx<n && ty<n && !blockedGrid()[tx][ty]) { order(s, {type:'walk', x:tx, y:ty}); hud(); }
}

// ───── Menüler ─────
function menu(title, entries, sx, sy) {
  const m = $('menu');
  m.innerHTML = `<b>${esc(title)}</b>` + entries.map((e,i) => `<button data-i="${i}">${e[0]}</button>`).join('');
  m.style.display = 'flex';
  m.style.left = clamp(sx-105, 6, cv.clientWidth-216) + 'px';
  m.style.top = clamp(sy-20, 6, Math.max(6, cv.clientHeight - m.offsetHeight - 6)) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; closeMenu(); entries[b.dataset.i][1](); hud(); };
}
const closeMenu = () => $('menu').style.display = 'none';
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const center = () => [cv.clientWidth/2, cv.clientHeight/2 - 80];

function objectMenu(o, sx, sy) {
  const def = OBJECTS[o.k], s = selected();
  const list = def.acts.filter(id => !(ACTS[id].baby && !inCouple(s)) && !(ACTS[id].earn && s.age==='child'))
    .map(id => { const a = ACTS[id]; return [`${a.e} ${a.n}${a.cost?` · ${a.cost}💰`:''}`, () => a.open === 'tree' ? openScreen('tree') : a.open ? openScreen(a.open, s) : order(s, {type:'obj', a:id, obj:o.id})]; });
  if (def.crib) G.sims.filter(m=>m.age==='baby').forEach(b => Object.entries(BABY_ACTS).forEach(([id,a]) => list.push([`${a.e} ${a.n}`, () => order(s, {type:'baby', a:id, who:b.id})])));
  if (home()) list.push(['✋ Taşı', () => startBuild(o.k, o)], [`💵 Sat · +${Math.round(def.price*.7)}💰`, () => sell(o)]);
  if (list.length) menu(def.n, list, sx, sy);
}
function selfMenu(s, sx, sy) {
  menu(s.name, [
    ['📋 Özelliklerim', () => openSheet('me')],
    ['💃 Dans et', () => { const r = rt(s.id); r.queue = []; r.act = {type:'walk',a:'dance',started:true,done:0,dur:30,fx:{fun:25,energy:-5}}; }],
    ['🛑 Her şeyi bırak', () => Object.assign(rt(s.id), {act:null, queue:[], path:[]})]
  ], sx, sy);
}
function socialMenu(who, name, sx, sy, fam) {
  const s = selected();
  const rel = fam ? G.love : G.rel[who.slice(4)] || 0;
  const couple = isCouple(s,fam);
  const list = Object.entries(SOCIAL).filter(([,a]) => (!a.spouse || couple) && (!a.kid || fam && fam.age !== 'adult' && s.age === 'adult') && (!a.min || rel >= a.min))
    .map(([id,a]) => [`${a.e} ${a.n}${a.cost?` · ${a.cost}💰`:''}`, () => order(s, {type:'social', a:id, who})]);
  const bed = home() && G.objects.find(o => OBJECTS[o.k].acts.includes('baby'));
  if (couple && bed && !G.preg) list.push(['👶 Bebek yap', () => order(s, {type:'obj', a:'baby', obj:bed.id})]);
  menu(`${name}${couple ? ` · aşk ${Math.round(G.love)}` : fam ? '' : ` · ilişki ${Math.round(rel)}`}`, list, sx, sy);
}
function petMenu(p, sx, sy) {
  const s = selected();
  menu(`${p.name} · bağ ${Math.round(p.love)}`, [
    ['🤚 Sev', () => order(s, {type:'pet', a:'pet', pet:p.id})],
    ['🧶 Oyna', () => order(s, {type:'pet', a:'play', pet:p.id})],
    ...(p.type === 'dog' ? [['🦮 Gezdir', () => order(s, {type:'pet', a:'walkdog', pet:p.id})]] : []),
    [`🥣 Mama ver · 10💰`, () => { if (G.money < 10) return toast('Paran yetmiyor'); G.money -= 10; p.hunger = 100; toast(`${p.name} afiyetle yedi`); }]
  ], sx, sy);
}
function babyMenu(b) {
  const s = adults().find(a => a.id === selected().id && !a.away) || adults().find(a => !a.away);
  if (!home()) return toast('Bebek evde seni bekliyor 🏠');
  if (!s) return toast('Evde ilgilenecek yetişkin yok');
  menu(`👶 ${b.name} · 🍼${Math.round(b.needs.hunger)} 🧷${Math.round(b.needs.hygiene)} 🤗${Math.round(b.needs.fun)} 💤${Math.round(b.needs.energy)}`,
    Object.entries(BABY_ACTS).map(([id,a]) => [`${a.e} ${a.n}`, () => order(s, {type:'baby', a:id, who:b.id})]), ...center());
}

// ───── Eşya yerleştirme ─────
function startBuild(k, existing) {
  if (!home()) travel('home');
  closeSheet(); closeMenu();
  if (existing) {
    if (walkers().some(s => rt(s.id).act?.obj === existing.id && rt(s.id).act.started)) return toast('Şu an biri kullanıyor');
    build = {k, x:existing.x, y:existing.y, r:existing.r, id:existing.id, moving:true};
  } else {
    const [w,d] = dim({k,r:0}), n = G.size; let spot = null;
    for (let i=n-w; i>=0 && !spot; i--) for (let j=n-d; j>=0; j--) if (fits(k,i,j,0)) { spot = [i,j]; break; }
    build = {k, x:spot?spot[0]:0, y:spot?spot[1]:0, r:0};
  }
  const b = $('buildbar');
  b.style.display = 'flex';
  b.innerHTML = `<button data-b="rot">🔄 Döndür</button><button class="ok" data-b="ok">✓ ${build.moving ? 'Yerleştir' : `Satın al ${OBJECTS[k].price}💰`}</button><button data-b="no">✕ Vazgeç</button>`;
  toast('Haritaya dokun veya sürükle');
}
function moveBuild([sx,sy]) {
  const [tx,ty] = tileAt(sx,sy), [w,d] = dim(build), n = G.size;
  build.x = clamp(tx - Math.floor((w-1)/2), 0, n-w); build.y = clamp(ty - Math.floor((d-1)/2), 0, n-d);
}
function endBuild() { build = null; $('buildbar').style.display = 'none'; save(); }
$('buildbar').onclick = e => {
  const a = e.target.closest('button')?.dataset.b; if (!a) return;
  if (a === 'no') return endBuild();
  if (a === 'rot') { build.r = build.r ? 0 : 1; const [w,d] = dim(build); build.x = clamp(build.x,0,G.size-w); build.y = clamp(build.y,0,G.size-d); return; }
  if (!fits(build.k, build.x, build.y, build.r, build.id)) return toast('Buraya sığmıyor, kırmızı yer dolu');
  if (build.moving) Object.assign(G.objects.find(o => o.id === build.id), {x:build.x, y:build.y, r:build.r});
  else {
    const price = OBJECTS[build.k].price;
    if (G.money < price) return toast('Yeterli paran yok, işe gitme vakti 💼');
    G.money -= price; G.objects.push({id:++uid, k:build.k, x:build.x, y:build.y, r:build.r}); toast(`${OBJECTS[build.k].n} alındı`);
  }
  unstick(); endBuild(); hud();
};
// eşya altında kalanları boş kareye al
function unstick() {
  const b = blockedGrid();
  const fix = p => { if (p.x !== null && b[Math.round(p.x)]?.[Math.round(p.y)]) { [p.x,p.y] = freeTile(); p.path = []; } };
  walkers().forEach(s => { const r = rt(s.id); if (!(r.act?.started && r.act.pose)) fix(r); });
  Object.values(pets).forEach(fix); visitors.forEach(fix);
}
function sell(o) {
  if (walkers().some(s => rt(s.id).act?.obj === o.id)) return toast('Şu an biri kullanıyor');
  if (OBJECTS[o.k].crib && G.sims.some(s => s.age==='baby')) return toast('Bebeğin beşiği satılamaz');
  G.money += Math.round(OBJECTS[o.k].price*.7); G.objects.splice(G.objects.indexOf(o), 1); save(); toast('Satıldı');
}

// ───── Paneller ─────
let sheet = null, shopCat = 'Yılbaşı', buildRoom = 'salon', petForm = {type:'cat', color:'#e8963c'};
function openSheet(p) { sheet = p; closeMenu(); if (build) endBuild(); $('sheet').style.display = 'flex'; $('sheetBody').scrollTop = 0; drawSheet(); }
function closeSheet() { sheet = null; $('sheet').style.display = 'none'; }
$('sheetClose').onclick = closeSheet;
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) openSheet(b.dataset.p); };

const bar = (v,c='#4ee06a') => `<div class="bar"><i style="width:${clamp(v)}%;background:${c}"></i></div>`;
function drawSheet() {
  const B = $('sheetBody'), T = $('sheetTitle'), s = selected();
  if (sheet === 'shop') {
    T.textContent = `🛒 Mağaza · ${Math.floor(G.money)} 💰`;
    const tabs = `<div class="tabs">${SHOP_CATS.map(c => `<button class="${c===shopCat?'on':''}" data-cat="${c}">${c}</button>`).join('')}</div>`;
    if (shopCat === 'Yapı') {
      const cost = G.size === 18 ? 1500 : G.size === 20 ? 3000 : 0;
      B.innerHTML = tabs + `<div class="label">Duvar rengi · 30💰</div><div class="dots">${WALLS.map(c => `<button class="${G.wall===c?'on':''}" style="background:${c}" data-wall="${c}"></button>`).join('')}</div>
        <div class="label">Zemin · 40💰 · önce oda seç</div><div class="opts">${Object.entries(ROOM_NAMES).map(([k,n]) => `<button class="${buildRoom===k?'on':''}" data-room="${k}">${n}</button>`).join('')}</div>
        <div class="dots">${FLOORS.map(c => `<button class="${G.floors[buildRoom]===c?'on':''}" style="background:${c}" data-floor="${c}"></button>`).join('')}</div>
        ${cost ? `<button class="go" data-expand="${cost}">🏗️ Evi büyüt (${G.size}×${G.size} → ${G.size+2}×${G.size+2}) · ${cost}💰</button>` : '<div class="hint">Ev en büyük haline ulaştı 🏡</div>'}`;
      return;
    }
    B.innerHTML = tabs + `<div class="grid">${Object.entries(OBJECTS).filter(([,o]) => o.cat===shopCat).map(([k,o]) => `<button class="${G.money<o.price?'off':''}" data-buy="${k}"><canvas width="160" height="132" data-icon="${k}"></canvas>${o.n}<br>${o.price}💰</button>`).join('')}</div>` +
      (shopCat === 'Yılbaşı' ? '<button class="go" data-tree="1">✨ Ağaç süsleme ekranı</button>' : '');
    B.querySelectorAll('[data-icon]').forEach(c => {
      const k = c.dataset.icon, o = OBJECTS[k], g = c.getContext('2d');
      const tall = k === 'tree' || k === 'pinktree', z = tall ? .62 : Math.min(1.1, 150/((o.w+o.d)*TW/2));
      const [mx,my] = iso(o.w/2, o.d/2);
      g.translate(80 - mx*z, (tall?122:92) - my*z); g.scale(z,z); drawObject(g, k, 0, 0, 0, 1, []);
    });
  } else if (sheet === 'work') {
    T.textContent = `💼 ${s.name}`;
    if (s.age !== 'adult') { B.innerHTML = `<div class="item">Çocuklar okula gider 🎒 Ders çalıştırmak için ona dokun.</div><button class="go" data-school="1" ${s.away?'disabled':''}>${s.away?'Okulda':'🎒 Okula gönder'}</button>`; return; }
    if (!s.job) { B.innerHTML = '<div class="hint">Bir meslek seç. Terfi için o mesleğin yeteneğini geliştir.</div>' + Object.entries(JOBS).map(([k,j]) => `<div class="item"><b>${j.e} ${j.n}</b><br>Günlük yaklaşık ${j.base}💰 · Gerekli yetenek: ${SKILLS[j.skill]}<button class="go" data-job="${k}">İşe başla</button></div>`).join(''); return; }
    const j = JOBS[s.job.id], done = s.job.lastDay === day();
    B.innerHTML = `<div class="item"><b>${j.e} ${j.titles[s.job.level]}</b> (seviye ${s.job.level+1}/5)<br>Maaş yaklaşık ${Math.round(j.base*(1+s.job.level*.55))}💰
      <br>Deneyim${bar(s.job.xp/((s.job.level+1)*60)*100)}${s.job.level<4?`Terfi için ${SKILLS[j.skill]} ${s.job.level+1} gerekli (şu an ${level(s,j.skill)})`:'En üst seviyedesin 🏆'}</div>
      ${s.away ? '<div class="hint">Şu an işte. Dönünce maaşın gelecek.</div>' : done ? '<div class="hint">Bugünkü mesai bitti. Yarın tekrar!</div>' :
      '<button class="go" data-work="go">🚗 İşe gönder</button><button class="go" data-work="play">🎮 Mesaiyi kendin oyna (%60\'a kadar fazla kazanç)</button>'}
      <button class="go" style="background:#ffffff1f" data-job="">İstifa et</button>`;
  } else if (sheet === 'map') {
    T.textContent = '🗺️ Mahalle';
    B.innerHTML = `<div class="grid"><button class="${G.loc==='home'?'on':''}" data-go="home"><big>🏡</big>Evimiz</button><button class="${G.loc==='park'?'on':''}" data-go="park"><big>🌳</big>Park</button><button class="${G.loc==='cafe'?'on':''}" data-go="cafe"><big>☕</big>Kafe</button></div>
      <div class="item"><b>🐾 Hayvan barınağı</b><div class="opts"><button class="${petForm.type==='cat'?'on':''}" data-pt="cat">🐱 Kedi · 150💰</button><button class="${petForm.type==='dog'?'on':''}" data-pt="dog">🐶 Köpek · 200💰</button></div>
      <div class="dots">${['#e8963c','#2f2b2b','#f4f1ea','#9a9ca3','#a0673d','#e8cfa0'].map(c => `<button class="${petForm.color===c?'on':''}" style="background:${c}" data-pc="${c}"></button>`).join('')}</div>
      <input id="petName" maxlength="12" placeholder="Adı ne olsun?" value="${esc(petForm.name||'')}"><button class="go" data-adopt="1">Sahiplen</button></div>`;
    $('petName').oninput = e => petForm.name = e.target.value;
  } else if (sheet === 'people') {
    T.textContent = '💞 İlişkiler';
    B.innerHTML = (G.couple.length > 1 ? `<div class="item">❤️ <b>Eşinle aşk</b> ${Math.round(G.love)}/100${bar(G.love,'#e8577a')}</div>` : '') +
      NPCS.map(n => { const v = G.rel[n.id]||0; return `<div class="item"><b>${n.name}</b> · ${v>=75?'Yakın dost 💛':v>=40?'Arkadaş':v>=10?'Tanıdık':'Yabancı'}${bar(v,'#ffd166')}<button class="go" data-invite="${n.id}">📞 Eve davet et</button></div>`; }).join('') +
      G.pets.map(p => `<div class="item">${p.type==='dog'?'🐶':'🐱'} <b>${esc(p.name)}</b><br>Bağ${bar(p.love,'#e8577a')}Tokluk${bar(p.hunger)}</div>`).join('');
  } else if (sheet === 'quests') {
    T.textContent = `🎯 Hedefler ${G.quest}/${QUESTS.length}`;
    B.innerHTML = QUESTS.slice(0, G.quest+3).map((q,i) => `<div class="item ${i>G.quest?'off':''}">${i<G.quest?'✅':i===G.quest?'👉':'⬜'} ${q.t} · ${q.reward}💰</div>`).join('') + (G.quest >= QUESTS.length ? '<div class="hint">Tüm hedefler tamam! Siz harika bir ailesiniz ❤️</div>' : '');
  } else if (sheet === 'me') {
    T.textContent = `👤 ${s.name}`;
    B.innerHTML = `<div class="item">Kişilik: <b>${s.trait}</b><br>${TRAITS[s.trait]}<br>Ruh hali: ${mood(s)>60?'😄 Mutlu':mood(s)>35?'🙂 İdare eder':'😞 Mutsuz'}</div>` +
      Object.entries(NEEDS).map(([k,[e,n]]) => `<div class="need">${e} ${n} ${bar(s.needs[k])}</div>`).join('') +
      `<div class="item" style="margin-top:10px">${Object.entries(SKILLS).map(([k,n]) => `${n}: seviye ${level(s,k)}${bar(s.skills[k]%100 || (s.skills[k]>=1000?100:0),'#4aa3df')}`).join('')}</div>
      <button class="go" data-look="1">👗 Görünüşü değiştir</button>`;
  } else {
    T.textContent = '⚙️ Menü';
    B.innerHTML = `<button class="go" data-auto="1">🤖 Karakterler kendi başına davransın: ${G.auto?'Açık':'Kapalı'}</button>
      <button class="go" data-me="1">👤 Seçili karakter</button>
      <div class="item"><b>Nasıl oynanır?</b><br>• Eşyaya dokun: yapılacak işi seç.<br>• Yere dokun: oraya yürü.<br>• Kişiye ya da hayvana dokun: etkileşim.<br>• Parmakla kaydır, iki parmakla yakınlaştır.<br>• ◎ düğmesi: karaktere yaklaş / tüm evi gör.<br>• Üstteki yüzlerden karakter değiştir.<br>• Para: İş sekmesi, resim, bilgisayar ve hedefler.<br>• Bebek: eşine veya yatağa dokunup "Bebek yap". Bebek 9 gün sonra doğar.<br>• Süs almak için sağdaki 🎄 düğmesine dokun.</div>
      <div class="item"><b>Telefona kur</b><br>iPhone: Safari'de Paylaş → "Ana Ekrana Ekle".<br>Android: Chrome menüsü → "Uygulamayı yükle".<br>Sonrasında internetsiz de açılır.</div>
      <button class="go" style="background:#8e3b46" data-reset="1">🗑️ Oyunu sıfırla</button>`;
  }
}
$('sheetBody').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, s = selected(), y = $('sheetBody').scrollTop;
  const pay = c => { if (G.money < c) { toast('Yeterli paran yok'); return false; } G.money -= c; return true; };
  if (d.cat) shopCat = d.cat;
  else if (d.buy) return startBuild(d.buy);
  else if (d.tree) { closeSheet(); return openScreen('tree'); }
  else if (d.wall) { if (d.wall !== G.wall && pay(30)) G.wall = d.wall; }
  else if (d.room) buildRoom = d.room;
  else if (d.floor) { if (d.floor !== G.floors[buildRoom] && pay(40)) G.floors[buildRoom] = d.floor; }
  else if (d.expand) { if (pay(+d.expand)) { G.size += 2; travel('home'); fitCamera(); toast('Evin büyüdü! 🏡'); } }
  else if (d.job !== undefined) { s.job = d.job ? {id:d.job, level:0, xp:0, lastDay:-1} : null; }
  else if (d.school) { s.away = G.t + 300; Object.assign(rt(s.id), {act:null,queue:[],path:[]}); s.skills.logic = Math.min(1000, s.skills.logic+40); closeSheet(); }
  else if (d.work) { closeSheet(); if (d.work === 'go') goWork(s); else openScreen('shift', s); return; }
  else if (d.go) { travel(d.go); return closeSheet(); }
  else if (d.pt) petForm.type = d.pt;
  else if (d.pc) petForm.color = d.pc;
  else if (d.adopt) { if (adopt(petForm.type, petForm.color, (petForm.name||'').trim() || (petForm.type==='dog'?'Karamel':'Pamuk'))) { petForm.name = ''; travel('home'); return closeSheet(); } }
  else if (d.invite) { invite(NPCS.find(n => n.id === d.invite)); return closeSheet(); }
  else if (d.auto) G.auto = !G.auto;
  else if (d.me) return openSheet('me');
  else if (d.look) { closeSheet(); return openScreen('creator', s); }
  else if (d.reset) {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Emin misin? Tekrar dokun, her şey silinecek'; return; }
    localStorage.removeItem(SAVE); G = null; location.reload(); return;
  }
  save(); hud(); drawSheet(); $('sheetBody').scrollTop = y;
};

// ───── Tam ekranlar ─────
let screenAnim = 0;
function showFull(html) { paused = true; closeMenu(); closeSheet(); $('full').innerHTML = html; $('full').style.display = 'flex'; }
function hideFull() { paused = false; screenAnim++; $('full').style.display = 'none'; $('full').innerHTML = ''; hudKey = ''; if (G) hud(); }
function openScreen(kind, arg) {
  if (kind === 'creator') creator({sim:arg, done:(name,look,trait) => { Object.assign(arg, {name,look,trait}); hideFull(); save(); }, cancel:hideFull});
  else if (kind === 'tree') treeScreen();
  else if (kind === 'shift') shiftGame(arg);
  else if (kind === 'pregnant') {
    showFull(`<div class="scroll"><div style="font-size:80px;margin-top:8vh">🤰</div><h2>${arg ? esc(arg.name)+' hamile!' : 'Bebek yolda!'}</h2><p style="margin:14px 0;line-height:1.6">Bebeğiniz <b>9 gün sonra</b> doğacak.<br><br>🛏️ Beşik almayı unutma:<br>Satın al → Yatak → Beşik (150💰)</p></div><button class="go" id="ok">Tamam</button>`);
    $('ok').onclick = () => { hideFull(); save(); };
  }
  else if (kind === 'birth') {
    showFull(`<h2>👶 Bebeğiniz doğdu!</h2><canvas id="preview"></canvas><div class="label">${arg.look.g==='k'?'Bir kızınız oldu 🎀':'Bir oğlunuz oldu 💙'} Adını koyun:</div><input id="babyName" maxlength="12" value="${arg.name}"><button class="go" id="ok">Hoş geldin!</button>`);
    previewLoop(() => arg.look, 'baby');
    $('ok').onclick = () => { arg.name = $('babyName').value.trim() || arg.name; hideFull(); save(); };
  }
}
function previewLoop(getLook, age) {
  const c = $('preview'), g = c.getContext('2d'), me = ++screenAnim;
  (function loop(t) {
    if (me !== screenAnim) return;
    const w = c.clientWidth, h = c.clientHeight, d = window.devicePixelRatio || 1;
    if (c.width !== Math.round(w*d)) { c.width = Math.round(w*d); c.height = Math.round(h*d); }
    g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h);
    const s = h/118;
    drawSim(g, getLook(), w/2, h-10, age==='baby'?s*1.8:s, {age, t:(t||0)/1000});
    requestAnimationFrame(loop);
  })();
}

const DEFAULT_LOOK = {
  k:{g:'k',skin:1,hair:0,hairColor:2,eye:1,brow:0,lips:1,beard:0,glasses:0,freckles:0,body:1,top:1,topColor:3,bottom:2,bottomColor:0,shoes:1,hat:0},
  e:{g:'e',skin:2,hair:7,hairColor:0,eye:0,brow:2,lips:0,beard:2,glasses:0,freckles:0,body:1,top:2,topColor:5,bottom:0,bottomColor:0,shoes:0,hat:0}
};
function creator({sim, title, def, done, cancel}) {
  let look = {...(sim ? sim.look : DEFAULT_LOOK[def])}, name = sim ? sim.name : '', trait = sim ? sim.trait : 'Neşeli', tab = 'Genel';
  showFull(`<h3>${esc(title || sim.name)}</h3><canvas id="preview"></canvas><div class="tabs" id="tabs"></div><div class="scroll" id="opts"></div><button class="go" id="ok">✓ Tamam</button>${cancel?'<button id="no">Vazgeç</button>':'<button id="rand">🎲 Rastgele</button>'}`);
  previewLoop(() => look, sim?.age);
  const dots = (k, colors) => `<div class="dots">${colors.map((c,i) => `<button class="${look[k]===i?'on':''}" style="background:${c}" data-k="${k}" data-v="${i}"></button>`).join('')}</div>`;
  const opts = (k, names) => `<div class="opts">${names.map((n,i) => `<button class="${look[k]===i?'on':''}" data-k="${k}" data-v="${i}">${n}</button>`).join('')}</div>`;
  const L = t => `<div class="label">${t}</div>`;
  function draw() {
    $('tabs').innerHTML = ['Genel','Saç','Yüz','Kıyafet','Kişilik'].map(t => `<button class="${t===tab?'on':''}" data-tab="${t}">${t}</button>`).join('');
    const O = $('opts'), y = O.scrollTop;
    O.innerHTML = tab === 'Genel' ? `<input id="nm" maxlength="12" placeholder="İsim yaz" value="${esc(name)}">${L('Cinsiyet')}<div class="opts"><button class="${look.g==='k'?'on':''}" data-g="k">Kadın</button><button class="${look.g==='e'?'on':''}" data-g="e">Erkek</button></div>${L('Ten rengi')}${dots('skin',SKINS)}${L('Vücut')}${opts('body',BODIES)}` :
      tab === 'Saç' ? L('Saç modeli') + opts('hair',HAIR_STYLES) + L('Saç rengi') + dots('hairColor',HAIR_COLORS) :
      tab === 'Yüz' ? L('Göz rengi') + dots('eye',EYE_COLORS) + L('Kaş') + opts('brow',BROWS) + L('Dudak') + opts('lips',LIPS) + L('Sakal / bıyık') + opts('beard',BEARDS) + L('Gözlük') + opts('glasses',GLASSES) + L('Çil') + opts('freckles',['Yok','Var']) :
      tab === 'Kıyafet' ? L('Üst') + opts('top',TOPS) + dots('topColor',CLOTH_COLORS) + L('Alt') + opts('bottom',BOTTOMS) + dots('bottomColor',CLOTH_COLORS) + L('Ayakkabı') + opts('shoes',SHOES) + L('Aksesuar') + opts('hat',HATS) :
      Object.entries(TRAITS).map(([t,d]) => `<button class="${t===trait?'on':''}" style="width:100%;margin-bottom:6px" data-trait="${t}">${t}<br><small>${d}</small></button>`).join('');
    O.scrollTop = y;
    if ($('nm')) $('nm').oninput = e => name = e.target.value;
  }
  draw();
  $('tabs').onclick = e => { const t = e.target.dataset.tab; if (t) { tab = t; draw(); $('opts').scrollTop = 0; } };
  $('opts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) look[b.dataset.k] = +b.dataset.v;
    else if (b.dataset.g && b.dataset.g !== look.g) look = {...DEFAULT_LOOK[b.dataset.g], skin:look.skin};
    else if (b.dataset.trait) trait = b.dataset.trait;
    draw();
  };
  $('ok').onclick = () => { if (!name.trim()) { tab = 'Genel'; draw(); return toast('Önce bir isim yaz ✏️'); } done(name.trim(), look, trait); };
  if ($('no')) $('no').onclick = cancel;
  if ($('rand')) $('rand').onclick = () => {
    const n = a => Math.random()*a.length|0, m = look.g === 'e';
    Object.assign(look, {skin:n(SKINS), hair:m?rnd([5,6,7,8]):rnd([0,1,2,3,4,6]), hairColor:Math.random()*7|0, eye:n(EYE_COLORS), top:m?rnd([0,1,2,3,4]):n(TOPS), topColor:n(CLOTH_COLORS), bottom:m?rnd([0,1,4]):n(BOTTOMS), bottomColor:n(CLOTH_COLORS), beard:m?n(BEARDS):0});
    draw();
  };
}

// Ağaç süsleme: süsü seç, ağaca dokun
let brush = 'red';
$('treeBtn').onclick = () => openScreen('tree');
function treeScreen() {
  showFull(`<div id="treeTop"></div><canvas id="treeCanvas"></canvas><div class="scroll" id="opts" style="max-height:32vh"></div><button class="go" id="ok">✓ Bitti</button>`);
  const c = $('treeCanvas'), g = c.getContext('2d'), me = ++screenAnim;
  const view = () => { const s = Math.min(c.clientWidth/140, c.clientHeight/215); return {s, ox:c.clientWidth/2, oy:c.clientHeight - 8*s}; };
  (function loop(t) {
    if (me !== screenAnim) return;
    const d = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, v = view();
    if (c.width !== Math.round(w*d) || c.height !== Math.round(h*d)) { c.width = Math.round(w*d); c.height = Math.round(h*d); }
    g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h);
    for (let i=0;i<40;i++) circle(g, (i*97)%w, (i*53 + (t||0)/40*(1+i%3*.4))%h, 1.2+i%3*.4, '#ffffff77');
    g.setTransform(d*v.s,0,0,d*v.s,d*v.ox,d*v.oy); drawTree(g, G.deco, (t||0)/1000);
    requestAnimationFrame(loop);
  })();
  const draw = () => {
    $('treeTop').innerHTML = `<b>🎄 ${G.deco.length} süs · ${Math.floor(G.money)} 💰</b><div class="hint">Süsü seç, ağaca dokunarak satın al ve as. "Sil" parasını geri verir.${G.objects.some(o=>/tree/.test(o.k))?'':'<br>Ağacı eve koymak için: Satın al → Yılbaşı'}</div>`;
    $('opts').innerHTML = `<div class="grid" style="grid-template-columns:repeat(4,1fr)"><button class="${brush==='erase'?'on':''}" data-o="erase"><big>🧽</big>Sil</button>${Object.entries(ORNAMENTS).map(([k,[n,p,type,col]]) =>
      `<button class="${brush===k?'on':''}" data-o="${k}"><big>${type==='emoji'?col:`<span style="color:${col==='rainbow'?'#ff7eb6':col}">●</span>`}</big>${n}<br>${p}💰</button>`).join('')}</div>`;
  };
  draw();
  $('opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; brush = b.dataset.o; const y = $('opts').scrollTop; draw(); $('opts').scrollTop = y; };
  c.onpointerdown = e => {
    const r = c.getBoundingClientRect(), v = view(), x = (e.clientX-r.left-v.ox)/v.s, y = (e.clientY-r.top-v.oy)/v.s;
    if (brush === 'erase') {
      let best = -1, bd = 14;
      G.deco.forEach((d,i) => { const q = Math.hypot(d.x-x, d.y-y); if (q < bd) { bd = q; best = i; } });
      if (best >= 0) { G.money += ORNAMENTS[G.deco[best].k][1]; G.deco.splice(best,1); }
    } else {
      const w = y < -148 ? 14 : y < -116 ? 30 : y < -82 ? 40 : y < -45 ? 50 : 58;
      if (y < -190 || y > -14 || Math.abs(x) > w) return;
      const price = ORNAMENTS[brush][1];
      if (G.money < price) return toast('Paran yetmiyor');
      if (G.deco.length >= 150) return toast('Ağaç tıka basa doldu!');
      G.money -= price;
      G.deco.push(brush === 'star' || brush === 'angel' ? {k:brush, x:0, y:-180} : {k:brush, x:Math.round(x), y:Math.round(y)});
    }
    draw(); save();
  };
  $('ok').onclick = () => { hideFull(); checkQuest(); };
}

// Mesai oyunu: sırayı aklında tut
function shiftGame(s) {
  const j = JOBS[s.job.id]; let round = 0, correct = 0, seq = [], i = 0, locked = true;
  const me = ++screenAnim;
  showFull(`<h2>${j.e} ${j.titles[s.job.level]}</h2><div id="info"></div><div id="seq" style="font-size:36px;min-height:96px"></div><div class="grid" id="keys">${j.items.map(x => `<button style="font-size:34px">${x}</button>`).join('')}</div><button id="no">Oyunu bırak, normal çalış</button>`);
  const later = (f,ms) => setTimeout(() => { if (me === screenAnim) f(); }, ms);
  const end = () => { hideFull(); goWork(s, correct/5*.6); toast(`Mesaide ${correct}/5 doğru`); };
  function next() {
    if (round === 5) return end();
    round++; i = 0; locked = true;
    seq = Array.from({length: Math.min(6, 2 + Math.ceil(round/2) + (s.job.level>1?1:0))}, () => rnd(j.items));
    $('info').textContent = `Sipariş ${round}/5 · aklında tut`; $('seq').textContent = seq.join(' ');
    later(() => { locked = false; $('seq').textContent = '❔ '.repeat(seq.length); $('info').textContent = `Sipariş ${round}/5 · aynı sırayla dokun`; }, 1400 + seq.length*450);
  }
  $('keys').onclick = e => {
    if (locked || e.target.tagName !== 'BUTTON') return;
    if (e.target.textContent !== seq[i]) { locked = true; $('info').textContent = 'Karıştı 😅 doğrusu:'; $('seq').textContent = seq.join(' '); return later(next, 1200); }
    i++; $('seq').textContent = [...seq.slice(0,i), ...Array(seq.length-i).fill('❔')].join(' ');
    if (i === seq.length) { correct++; locked = true; $('info').textContent = 'Harika! ✨'; later(next, 700); }
  };
  $('no').onclick = end;
  next();
}

// ───── Açılış ─────
function start() {
  placeSims(); fitCamera(); hud();
  if (G.loc !== 'home') { G.loc = 'home'; placeSims(); fitCamera(); }
}
function intro() {
  showFull(`<div class="scroll"><h1 style="margin-top:8vh">🏡 Bizim Ev</h1><p style="margin:14px 0;line-height:1.6">Kendini ve eşini oluştur, evinizi döşeyin, çalışın, yılbaşı ağacını süsleyin, hayvan sahiplenin, ailenizi büyütün.</p></div><button class="go" id="ok">✨ Yeni hayata başla</button>`);
  $('ok').onclick = () => creator({title:'Önce sen 💁‍♀️', def:'k', done:(n1,l1,t1) => {
    const me = newSim(n1,l1,t1);
    const finishUp = list => { newGame(list); hideFull(); start(); toast('Hoş geldin! Eşyalara dokunarak başla 👆'); };
    creator({title:'Şimdi eşin 🤵', def:'e', done:(n2,l2,t2) => finishUp([me, newSim(n2,l2,t2)])});
  }});
}

let last = 0, hudTimer = 0;
function frame(t) {
  const dt = Math.min(.1, (t-last)/1000 || 0); last = t; now = t/1000;
  if (G && !paused) { tick(dt); render(); if ((hudTimer += dt) > .3) { hudTimer = 0; hud(); } }
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { if (G) fitCamera(); });
addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);
if (load()) start(); else intro();
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { save(); location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
