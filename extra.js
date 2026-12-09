'use strict';
// ───── Bahçe eşyaları ─────
Object.assign(ACTS, {
  harvest:A('Bak ve hasat et','🌱',40,{fun:25,hygiene:-8},{harvest:30}),
  bbq:A('Mangal yak','🍖',70,{},{cost:40,feast:true,skill:['cook',30]}),
  swim:A('Havuza gir','🏊',45,{fun:48,energy:-8,hygiene:10},{pose:'sit',skill:['fit',15]}),
  hammock:A('Hamakta uzan','😌',60,{energy:30,fun:15},{pose:'sit'})
});
Object.assign(OBJECTS, {
  flowerbed:O('Bahçe','Çiçek tarhı',40,2,1,[[.05,.1,0,1.9,.8,.18,'#7a5539'],...[0,1,2,3,4].flatMap(i => [[.25+i*.34,.45,.18,.05,.05,.3,'#3e9a52'],[.2+i*.34,.4,.46,.16,.16,.14,['#ff7eb6','#ffd166','#e63946','#fff','#9b5de5'][i]]])],['harvest']),
  vegbed:O('Bahçe','Sebze tarhı',50,2,1,[[.05,.1,0,1.9,.8,.18,'#6b4226'],...[0,1,2,3].flatMap(i => [[.2+i*.42,.35,.18,.26,.26,.2,'#51b366'],[.28+i*.42,.43,.38,.1,.1,.1,i%2?'#e63946':'#f77f00']])],['harvest']),
  bbq:O('Bahçe','Mangal',120,1,1,[[.2,.2,0,.08,.08,.55,'#333'],[.72,.2,0,.08,.08,.55,'#333'],[.2,.72,0,.08,.08,.55,'#333'],[.72,.72,0,.08,.08,.55,'#333'],[.12,.12,.55,.76,.76,.25,'#2b2b33'],[.2,.2,.8,.6,.6,.03,'#e8553e'],[.3,.35,.83,.4,.1,.08,'#8d4a2b'],[.3,.55,.83,.4,.1,.08,'#8d4a2b']],['bbq']),
  pool:O('Bahçe','Havuz',450,3,2,[[0,0,0,3,2,.3,'#e9eef2'],[.15,.15,.3,2.7,1.7,.03,'#58bdf0'],[.5,.5,.33,.5,.12,.01,'#bfe9ff'],[1.8,1.2,.33,.6,.12,.01,'#bfe9ff']],['swim'],{seat:[1.5,1,.1],cap:2}),
  hammock:O('Bahçe','Hamak',90,2,1,[[.05,.45,0,.1,.1,1,'#8d5f3d'],[1.85,.45,0,.1,.1,1,'#8d5f3d'],[.15,.3,.45,1.7,.4,.07,'#ff7eb6'],[.15,.45,.52,.2,.1,.3,'#ddd'],[1.65,.45,.52,.2,.1,.3,'#ddd']],['hammock'],{seat:[1,.6,.4]}),
  gswing:O('Bahçe','Bahçe salıncağı',150,2,1,OBJECTS.swing.boxes,['swing'],{seat:[1,.5,.5]}),
  gbench:O('Bahçe','Bahçe bankı',60,2,1,OBJECTS.bench.boxes,['bench'],{seat:[1,.6,.35],cap:2}),
  gfountain:O('Bahçe','Süs havuzu',200,2,2,OBJECTS.fountain.boxes,['fountain']),
  gtree:O('Bahçe','Meyve ağacı',70,1,1,[],['harvest'],{art:'ptree'}),
  gflower:O('Bahçe','Saksı çiçeği',20,1,1,[[.35,.35,0,.3,.3,.45,'#c0673f']],['water'],{art:'flowers'})
});
SHOP_CATS.splice(SHOP_CATS.length-1, 0, 'Bahçe', 'Duvar');
LOTS.garden = {n:10, name:'Bahçem'};
const startGarden = () => [['gtree',0,0],['gtree',4,0],['flowerbed',1,3],['gbench',6,2],['gflower',9,0]].map(([k,x,y]) => ({id:++uid,k,x,y,r:0}));

// Eski kayıtlarda eksik alanları tamamla
function ensure() {
  G.garden = G.garden || startGarden();
  G.wallItems = G.wallItems || [];
  G.wishes = G.wishes || {};
  G.sims.forEach((s,i) => s.nextB = s.nextB || day() + 5 + i*4);
  G.nextNY = G.nextNY || day() + 8;
  G.news = G.news || [];
}

// ───── Duvar eşyaları ve fotoğraflar ─────
const WALL = {
  clock:['🕰️','Duvar saati',30], mirror:['🪞','Ayna',45], shelf:['📚','Raf',35], painting:['🏞️','Manzara tablosu',60],
  heartart:['💗','Kalp tablo',40], curtain:['🎀','Perde',40], garland:['🎄','Yılbaşı süsü',35], fairy:['💡','Işık zinciri',45]
};
const PHOTO_KEY = 'bizimEvPhotos';
let photos = {};
try { photos = JSON.parse(localStorage.getItem(PHOTO_KEY)) || {}; } catch (e) {}
const photoImgs = {};
function photoImg(id) {
  if (!photoImgs[id] && photos[id]) { photoImgs[id] = new Image(); photoImgs[id].src = photos[id]; }
  return photoImgs[id];
}
// iki arka duvarda boş yerler (pencerelere denk gelmez)
function wallSlots() {
  const n = G.size, a = [];
  for (let p = 3.2; p + 1.4 < n - 2.8; p += 1.7) a.push(['R',p], ['L',p]);
  return a;
}
function addWallItem(k, extra) {
  const slot = wallSlots().find(([side,p]) => !G.wallItems.some(w => w.side === side && w.p === p));
  if (!slot) { toast('Duvarda boş yer kalmadı'); return false; }
  G.wallItems.push({id:++uid, k, side:slot[0], p:slot[1], ...extra});
  return true;
}
function drawWallItems(g, t) {
  for (const w of G.wallItems) {
    g.save();
    const [ox,oy] = w.side === 'R' ? iso(w.p, 0, 2.35) : iso(0, w.p+1.3, 2.35);
    g.transform(1, w.side === 'R' ? .5 : -.5, 0, 1, ox, oy);      // 42×50'lik düz yüzey
    const r = (x,y,wd,h,c) => { g.fillStyle = c; g.fillRect(x,y,wd,h); };
    if (w.k === 'photo') { r(-1,-1,44,54,'#d9a441'); r(2,2,38,48,'#fff8ee'); const im = photoImg(w.ph); if (im && im.complete && im.naturalWidth) g.drawImage(im, 4,4,34,44); }
    else if (w.k === 'clock') { circle(g,21,20,16,'#fff'); g.strokeStyle='#6b4226'; g.lineWidth=3; g.stroke(); const m = G.t%60/60*6.283, h = G.t/720*6.283; line(g,[[21,20],[21+Math.sin(m)*12,20-Math.cos(m)*12]],'#222',1.5); line(g,[[21,20],[21+Math.sin(h)*8,20-Math.cos(h)*8]],'#222',2.5); }
    else if (w.k === 'mirror') { oval(g,21,25,17,24,'#e8a0b4'); oval(g,21,25,14,21,'#cdeeff'); line(g,[[14,14],[22,8]],'#fff',3); }
    else if (w.k === 'shelf') { r(0,34,42,4,'#8d6240'); r(4,18,6,16,'#c1121f'); r(11,14,5,20,'#2456a6'); r(17,20,7,14,'#f4b400'); circle(g,33,28,6,'#51b366'); }
    else if (w.k === 'painting') { r(0,4,42,34,'#8d6240'); r(3,7,36,28,'#9fd8ff'); circle(g,31,14,4,'#ffd166'); poly(g,[[3,35],[16,17],[28,35]],'#3f8f4d'); poly(g,[[18,35],[30,22],[39,35]],'#51b366'); }
    else if (w.k === 'heartart') { r(2,4,38,38,'#fff'); circle(g,15,19,7,'#ff5c93'); circle(g,27,19,7,'#ff5c93'); poly(g,[[8.5,22],[33.5,22],[21,37]],'#ff5c93'); }
    else if (w.k === 'curtain') { r(-4,0,50,4,'#8d6240'); poly(g,[[-2,4],[14,4],[5,40],[10,62],[-2,62]],'#ff9ec4'); poly(g,[[44,4],[28,4],[37,40],[32,62],[44,62]],'#ff9ec4'); }
    else if (w.k === 'garland') { line(g,[[0,8],[10,18],[21,22],[32,18],[42,8]],'#2a6f4e',8); for (const [x,y] of [[8,16],[21,22],[34,16]]) circle(g,x,y,4,'#e63946'); }
    else if (w.k === 'fairy') { line(g,[[0,4],[21,16],[42,4]],'#333',1.5); for (let i=0;i<6;i++) { g.globalAlpha = .5+.5*Math.sin(t*4+i); circle(g,3+i*7.2, 6+Math.sin(i/5*3.14)*11,3.5,['#ff595e','#ffd166','#6ee7a8','#5ec8ff','#ff9ee5','#fff3a0'][i]); } g.globalAlpha = 1; }
    g.restore();
  }
}
function pickPhoto() {
  if (G.money < 20) return toast('Çerçeve için 20💰 gerekli');
  const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
  input.onchange = () => {
    const f = input.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 240; c.height = 310;
      const s = Math.max(240/img.width, 310/img.height);
      c.getContext('2d').drawImage(img, (240-img.width*s)/2, (310-img.height*s)*.3, img.width*s, img.height*s);
      const id = 'p' + (++uid);
      photos[id] = c.toDataURL('image/jpeg', .75);
      try { localStorage.setItem(PHOTO_KEY, JSON.stringify(photos)); } catch (e) { delete photos[id]; return toast('Telefonda fotoğraf için yer kalmadı'); }
      if (addWallItem('photo', {ph:id})) { G.money -= 20; toast('Fotoğrafınız duvara asıldı 🖼️'); save(); closeSheet(); travel('home'); fitCamera(); }
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => toast('Bu fotoğraf açılamadı');
    img.src = URL.createObjectURL(f);
  };
  input.click();
}
function removeWallItem(id) {
  const i = G.wallItems.findIndex(w => w.id === id); if (i < 0) return;
  const w = G.wallItems[i];
  if (w.k === 'photo') { delete photos[w.ph]; delete photoImgs[w.ph]; try { localStorage.setItem(PHOTO_KEY, JSON.stringify(photos)); } catch (e) {} }
  G.money += w.k === 'photo' ? 14 : Math.round(WALL[w.k][2]*.7);
  G.wallItems.splice(i,1); save();
}
const wallShop = () => `<button class="go" data-photo="1">📷 Telefondan fotoğraf as · 20💰</button><div class="hint">Fotoğraf yalnızca bu telefonda kalır.</div>
  <div class="grid">${Object.entries(WALL).map(([k,[e,n,p]]) => `<button class="${G.money<p?'off':''}" data-wbuy="${k}"><big>${e}</big>${n}<br>${p}💰</button>`).join('')}</div>
  ${G.wallItems.length ? '<div class="label">Duvardakiler (dokununca satılır)</div><div class="opts">' + G.wallItems.map(w => `<button data-wsell="${w.id}">${w.k==='photo'?'🖼️ Fotoğraf':WALL[w.k][0]+' '+WALL[w.k][1]} ✕</button>`).join('') + '</div>' : ''}`;

// ───── Ses ve müzik (dosyasız, anında üretilir) ─────
let soundOn = localStorage.getItem('bizimEvSound') !== '0', ac = null, musicStep = 0;
function tone(freq, at, dur, vol, type='sine') {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at+.02); g.gain.exponentialRampToValueAtTime(.0001, at+dur);
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at+dur+.05);
}
const hz = n => 440 * Math.pow(2, (n-69)/12);
const SFX = {pop:[[76,0]], coin:[[83,0],[88,.08]], love:[[72,0],[76,.1],[79,.2],[84,.3]], win:[[72,0],[72,.12],[79,.24],[84,.4]], no:[[55,0],[50,.14]]};
function sfx(name) {
  if (!soundOn || !ac) return;
  for (const [n,d] of SFX[name]) tone(hz(n), ac.currentTime+d, .25, .09, 'triangle');
}
// Jingle Bells (kamu malı), yumuşak ve yavaş; arada sessizlik
const TUNE = [76,76,76,0,76,76,76,0,76,79,72,74,76,0,0,0,77,77,77,77,77,76,76,76,76,74,74,76,74,0,79,0,76,76,76,0,76,76,76,0,76,79,72,74,76,0,0,0,77,77,77,77,77,76,76,76,79,79,77,74,72,0,0,0, ...Array(24).fill(0)];
setInterval(() => {
  if (!soundOn || !ac || ac.state !== 'running' || document.hidden) return;
  const i = musicStep++ % TUNE.length;
  if (TUNE[i]) tone(hz(TUNE[i]), ac.currentTime, .5, .035);
  if (i % 8 === 0) tone(hz([48,48,53,48][(i/8)%4|0]), ac.currentTime, 1.8, .035);
}, 300);
addEventListener('pointerdown', () => {
  if (!soundOn) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ac && AC) ac = new AC();
  if (ac && ac.state === 'suspended') ac.resume();
});
function toggleSound() { soundOn = !soundOn; localStorage.setItem('bizimEvSound', soundOn?'1':'0'); if (!soundOn && ac) ac.suspend(); else if (ac) ac.resume(); }

// ───── İstekler ─────
const WISHES = [
  ['🤗','Bana sarıl','hug'], ['😘','Bir öpücük istiyorum','kiss'], ['💃','Dans edelim mi?','dance'], ['🍿','Film gecesi yapalım','movie'], ['🌸','Bana güzel bir şey söyle','praise'],
  ['🍳','Ev yemeği çekti canım','cook'], ['📺','Biraz televizyon keyfi','tv'], ['🚿','Güzel bir duş alsam','shower'], ['🌳','Parka gidelim','park'], ['☕','Kafede oturalım','cafe'],
  ['🎁','Bana hediye al','present'], ['🌱','Bahçeyle ilgilenelim','harvest'], ['💬','Biraz konuşalım','chat']
];
function wishTick() {
  for (const s of G.sims.filter(inCouple)) {
    const w = G.wishes[s.id];
    if (w && w.i !== undefined) {
      const [e,text,stat] = WISHES[w.i];
      if ((G.stats[stat]||0) > w.base) {
        G.money += 30; s.needs.fun = clamp(s.needs.fun+25); s.needs.social = clamp(s.needs.social+15); G.love = clamp(G.love+3);
        G.wishes[s.id] = {next:G.t+240}; toast(`💖 ${s.name} isteği gerçekleşti: ${e} +30💰`); sfx('love');
      }
    } else if (!w || G.t >= w.next) {
      const i = Math.random()*WISHES.length|0;
      G.wishes[s.id] = {i, base:G.stats[WISHES[i][2]]||0};
    }
  }
}
const wishText = s => { const w = G.wishes?.[s.id]; return w && w.i !== undefined ? `💭 ${WISHES[w.i][0]} ${WISHES[w.i][1]}` : ''; };

// ───── İkisi de yatınca sabah ─────
function maybeMorning() {
  const pair = G.sims.filter(inCouple);
  if (!pair.length || pair.some(s => s.away || !(rt(s.id).act?.a === 'sleep' || rt(s.id).act?.a === 'nap') || !rt(s.id).act.started)) return;
  const hour = G.t/60 % 24, night = hour >= 18 || hour < 7;
  if (!night && (pair.every(s => rt(s.id).act.auto) || pair.some(s => rt(s.id).act.a !== 'sleep'))) return;
  let target = Math.floor(G.t/1440)*1440 + 7*60; if (target <= G.t) target += 1440;
  G.t = target;
  for (const s of G.sims) {
    if (s.away) continue;
    Object.assign(s.needs, {energy:100, bladder:Math.max(s.needs.bladder,70), hunger:Math.max(s.needs.hunger-10,55), hygiene:Math.max(s.needs.hygiene-5,60), fun:Math.max(s.needs.fun,60)});
    Object.assign(rt(s.id), {act:null, queue:[], path:[]});
  }
  G.pets.forEach(p => p.hunger = Math.max(p.hunger-10, 40));
  const f = document.getElementById('fade'); f.classList.add('show'); setTimeout(() => f.classList.remove('show'), 1800);
  save();
}
function sleepTogether(bed) {
  const pair = G.sims.filter(s => inCouple(s) && !s.away);
  pair.forEach(s => { Object.assign(rt(s.id), {act:null, queue:[], path:[]}); order(s, {type:'obj', a:'sleep', obj:bed.id}); });
}

// ───── Kutlamalar ─────
function celebrate(title, text, cake) {
  showFull(`<h2>${title}</h2><canvas id="party" style="flex:1;min-height:0;border-radius:18px;background:#12203a"></canvas><div>${text}</div><button class="go" id="ok">Devam et</button>`);
  sfx('win');
  const c = document.getElementById('party'), g = c.getContext('2d'), me = ++screenAnim;
  let sparks = [], hearts = [], f = 0;
  (function loop() {
    if (me !== screenAnim) return;
    const d = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w*d)) { c.width = Math.round(w*d); c.height = Math.round(h*d); }
    g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h);
    if (f++ % 35 === 0) { const x = Math.random()*w, y = Math.random()*h*.45, hue = Math.random()*360; for (let i=0;i<36;i++) { const a = i/36*6.283, v = 1+Math.random()*2; sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,hue,l:55}); } }
    if (f % 12 === 0) hearts.push({x:Math.random()*w, y:h+20, v:1+Math.random()*2, s:16+Math.random()*20});
    sparks = sparks.filter(p => { p.x+=p.vx; p.y+=p.vy; p.vy+=.025; circle(g,p.x,p.y,2,`hsla(${p.hue},100%,65%,${p.l/55})`); return --p.l > 0; });
    hearts = hearts.filter(p => { p.y -= p.v; emoji(g,'💗',p.x,p.y,p.s); return p.y > -30; });
    const fam = G.sims, step = Math.min(90, w/(fam.length+.5));
    fam.forEach((s,i) => drawSim(g, s.look, w/2 + (i-(fam.length-1)/2)*step, h-14 - Math.abs(Math.sin(f/12+i))*8, 1.3, {age:s.age, wave:true, t:f/60}));
    if (cake) { emoji(g,'🎂',w/2,h*.45,70); } else emoji(g,'🎄',w/2,h*.42,80);
    requestAnimationFrame(loop);
  })();
  document.getElementById('ok').onclick = () => { hideFull(); save(); };
}
function party(kind, who) {
  const price = kind === 'ny' ? 0 : 40;
  if (G.money < price) return toast('Pasta için 40💰 gerekli');
  G.money -= price;
  G.sims.forEach(s => { s.needs.fun = 100; s.needs.social = 100; s.needs.hunger = clamp(s.needs.hunger+40); });
  G.love = clamp(G.love+8);
  const gift = kind === 'ny' ? 100 : 60; G.money += gift;
  if (kind === 'ny') celebrate('🎆 Mutlu Yıllar!', `Yeni yıla birlikte girdiniz. Hediye zarfından ${gift}💰 çıktı.`);
  else celebrate(`🎂 ${who ? 'İyi ki doğdun ' + esc(who.name) : 'Parti zamanı'}!`, `Herkes çok mutlu. Hediye: ${gift}💰`, true);
}
function checkDates() {
  if (day() >= G.nextNY) { G.nextNY = day()+20; return party('ny'); }
  const s = G.sims.find(m => day() >= m.nextB);
  if (s) {
    s.nextB = day()+15;
    showFull(`<div class="scroll"><div style="font-size:80px;margin-top:10vh">🎂</div><h2>Bugün ${esc(s.name)} doğum günü!</h2><p style="margin:12px">Pastayla kutlayalım mı?</p></div><button class="go" id="ok">Kutla · 40💰</button><button id="no">Sonra</button>`);
    document.getElementById('ok').onclick = () => { hideFull(); party('bday', s); };
    document.getElementById('no').onclick = hideFull;
  }
}

// ───── Meslek oyunları: her işin kendi oyunu ─────
const mix = a => [...a].sort(() => Math.random()-.5);
const keys = (list, cls='') => `<div class="grid ${cls}">${list.map((x,i) => `<button data-i="${i}" style="font-size:32px">${x}</button>`).join('')}</div>`;
// her oyun: tur çizer, bitince done(doğruMu) çağırır
const GAMES = {
  chef(box, done) {                         // tarifteki malzemeleri tabağa koy
    const all = ['🍅','🧀','🥬','🍗','🍞','🥚','🍄','🫒','🌽'], want = mix(all).slice(0,3), got = new Set(), opts = mix(all);
    box.innerHTML = `<p>Siparişteki malzemeleri tabağa koy</p><div style="font-size:42px;margin:8px">${want.join(' ')}</div><div style="font-size:42px;min-height:60px" id="plate">🍽️</div>${keys(opts)}`;
    box.onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const x = opts[b.dataset.i];
      if (!want.includes(x)) return done(false);
      got.add(x); b.classList.add('on'); document.getElementById('plate').textContent = '🍽️ ' + [...got].join('');
      if (got.size === 3) done(true);
    };
  },
  style(box, done) {                        // müşteriyi istediği renge ve modele getir
    const hs = mix([0,1,3,4,6]).slice(0,3), cs = mix([1,2,4,5,6,8,9]).slice(0,4), wantH = rnd(hs), wantC = rnd(cs);
    const look = {...fullLook({g:'k'}), skin:Math.random()*6|0, hair:2, hairColor:0, top:0, topColor:Math.random()*12|0};
    box.innerHTML = `<p>Müşteri istiyor: <b>${HAIR_STYLES[wantH]}</b> model ve <span style="display:inline-block;width:22px;height:22px;border-radius:50%;vertical-align:middle;background:${HAIR_COLORS[wantC]};border:2px solid #fff"></span> renk</p>
      <canvas id="cust" width="300" height="300" style="width:170px;height:170px"></canvas><div class="opts">${hs.map(h => `<button data-h="${h}">✂️ ${HAIR_STYLES[h]}</button>`).join('')}</div><div class="dots">${cs.map(c => `<button data-c="${c}" style="background:${HAIR_COLORS[c]}"></button>`).join('')}</div>`;
    const g = document.getElementById('cust').getContext('2d');
    const paint = () => { g.clearRect(0,0,300,300); drawSim(g, look, 150, 400, 3.4, {noShadow:true, t:1}); };
    paint();
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.h !== undefined) { if (+b.dataset.h !== wantH) return done(false); look.hair = wantH; }
      else { if (+b.dataset.c !== wantC) return done(false); look.hairColor = wantC; }
      paint(); if (look.hair === wantH && look.hairColor === wantC) done(true);
    };
  },
  tech(box, done) {                         // ekrandaki bütün hataları yakala
    const bugs = new Set(mix([...Array(16).keys()]).slice(0,4)); let left = 4;
    box.innerHTML = `<p>Koddaki 4 böceği yakala 🐞</p>${keys(Array.from({length:16}, (_,i) => bugs.has(i) ? '🐞' : rnd(['📄','⚙️','📁','🧩'])), 'four')}`;
    box.onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b || b.textContent === '✅') return;
      if (!bugs.has(+b.dataset.i)) return done(false);
      b.textContent = '✅'; sfx('pop'); if (!--left) done(true);
    };
  },
  art(box, done) {                          // örnek deseni boya
    const colors = ['#e63946','#ffd166','#3a86ff'], target = Array.from({length:9}, () => Math.random()*3|0), now_ = Array(9).fill(-1); let brush_ = 0;
    const grid = (a, id, size) => `<div id="${id}" style="display:grid;grid-template-columns:repeat(3,${size}px);gap:4px;justify-content:center;margin:8px auto">${a.map((c,i) => `<button data-cell="${i}" style="width:${size}px;height:${size}px;padding:0;border-radius:6px;background:${c<0?'#fff':colors[c]}"></button>`).join('')}</div>`;
    box.innerHTML = `<p>Soldaki gibi boya: renk seç, karelere dokun</p><div class="label">Örnek</div>${grid(target,'goal',30)}<div class="label">Senin tuvalin</div>${grid(now_,'canvas',56)}<div class="dots">${colors.map((c,i) => `<button class="${i?'':'on'}" data-p="${i}" style="background:${c}"></button>`).join('')}</div>`;
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p !== undefined) { brush_ = +b.dataset.p; box.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); return; }
      if (!b.closest('#canvas')) return;
      const i = +b.dataset.cell; now_[i] = brush_; b.style.background = colors[brush_];
      if (now_.every((c,j) => c === target[j])) done(true);
    };
  },
  coach(box, done) {                        // ritim: yeşildeyken dokun, 3 tekrar
    let reps = 0, x = 0; const t0 = performance.now(), me = screenAnim, move = rnd(['🏋️ Ağırlık','🤸 Esneme','🥊 Boks','⚽ Şut']);
    box.innerHTML = `<p>${move}: çizgi yeşildeyken dokun (3 tekrar)</p><div style="font-size:70px" id="rep">💪</div><div style="position:relative;height:30px;border-radius:15px;background:#ffffff26;overflow:hidden;margin:12px 0"><i style="position:absolute;left:35%;width:30%;top:0;bottom:0;background:#4ee06a"></i><u id="mark" style="position:absolute;top:0;bottom:0;width:8px;background:#fff"></u></div><button class="go" data-hit="1" style="padding:22px;font-size:20px">HADİ!</button>`;
    const mark = document.getElementById('mark');
    (function run(t) {
      if (me !== screenAnim || !mark.isConnected) return;
      x = Math.max(0, ((t||t0)-t0)/17 % 200); if (x > 100) x = 200-x;
      mark.style.left = x*.97+'%'; requestAnimationFrame(run);
    })();
    box.onclick = e => {
      if (!e.target.dataset.hit) return;
      if (x < 30 || x > 70) return done(false);
      sfx('pop'); document.getElementById('rep').textContent = '💪'.repeat(++reps);
      if (reps === 3) done(true);
    };
  },
  vet(box, done) {                          // hastanın derdine uygun tedavi
    const cases = [['Ateşi var','🤒','💊'],['Patisi yaralanmış','🤕','🩹'],['Karnı çok aç','😿','🥣'],['Çamura bulanmış','🟤','🛁'],['Canı sıkılıyor','😔','🧶'],['Aşı günü gelmiş','📅','💉']];
    const [text,e_,cure] = rnd(cases), opts = mix(['💊','🩹','🥣','🛁','🧶','💉']), type = rnd(['dog','cat']);
    box.innerHTML = `<p>${type==='dog'?'Minik köpek':'Minik kedi'}: <b>${text}</b> ${e_}</p><canvas id="pat" width="300" height="240" style="width:170px;height:136px"></canvas>${keys(opts)}`;
    const g = document.getElementById('pat').getContext('2d'); g.translate(140,200); g.scale(5,5); drawPet(g, {type, color:rnd(['#e8963c','#a0673d','#9a9ca3','#f4f1ea'])}, 0, 0, 1, false, false);
    box.onclick = ev => { const b = ev.target.closest('[data-i]'); if (b) done(opts[b.dataset.i] === cure); };
  }
};
function shiftGame(s) {
  const j = JOBS[s.job.id]; let round = 0, correct = 0;
  const me = ++screenAnim;
  showFull(`<h2>${j.e} ${j.titles[s.job.level]}</h2><div id="info"></div><div class="scroll" id="game"></div><button id="no">Oyunu bırak, normal çalış</button>`);
  const box = document.getElementById('game'), info = document.getElementById('info');
  const end = () => { hideFull(); goWork(s, correct/5*.6); toast(`Mesaide ${correct}/5 başarılı`); };
  function next() {
    if (round === 5) return end();
    round++; box.onclick = null; info.textContent = `Müşteri ${round}/5 · başarılı ${correct}`;
    let open = true;
    GAMES[s.job.id](box, ok => {
      if (!open) return; open = false; box.onclick = null;
      if (ok) correct++;
      info.textContent = ok ? 'Harika iş! ✨' : 'Bu olmadı, sıradaki 😅'; sfx(ok?'coin':'no');
      setTimeout(() => { if (me === screenAnim) next(); }, 800);
    });
  }
  document.getElementById('no').onclick = end;
  next();
}

// ───── Aile hayatı: haberler, hamilelik, bebeğin ilkleri, okul ─────
const news = (title, text) => G.news.push([title, text]);
function showNews() { const n = G.news.shift(); if (n) { celebrate(n[0], n[1]); save(); } }
function schoolGo(s) {
  s.school = true; s.schoolDay = day(); s.away = G.t + 180;
  Object.assign(rt(s.id), {act:null, queue:[], path:[]});
  toast(s.name + ' okula gitti 🎒');
  if (G.sims[G.sel].away) { const i = G.sims.findIndex(x => !x.away && x.age !== 'baby'); if (i >= 0) G.sel = i; }
}
function lifeTick() {
  const hour = G.t/60 % 24, p = G.preg;
  if (p) {
    const d = pregDay();
    p.seen = p.seen || 0;
    if (d >= 3 && p.seen < 3) { p.seen = 3; news('🦶 İlk tekme!', 'Karnında bir kıpırtı... Bebeğiniz size merhaba dedi.'); }
    else if (d >= 6 && p.seen < 6) { p.seen = 6; p.g = Math.random() < .5 ? 'k' : 'e'; news('🩺 Doktor kontrolü', p.g === 'k' ? 'Bir kızınız olacak 🎀' : 'Bir oğlunuz olacak 💙'); }
    else if (d >= 8 && p.seen < 8) { p.seen = 8; news('🧳 Yarın büyük gün', G.objects.some(o => o.k === 'crib') ? 'Beşik hazır, çanta kapıda. Bebek yarın geliyor!' : 'Bebek yarın geliyor! Beşik almayı unutma (Satın al → Yatak).'); }
  }
  for (const s of G.sims) {
    if (s.age === 'baby') {
      const d = day() - s.bornDay;
      if (d >= 1 && !s.smiled) { s.smiled = true; news('😊 İlk gülücük', s.name + ' size bakıp gülümsedi.'); }
      if (d >= 2 && !s.spoke) { s.spoke = true; news('🗣️ İlk kelimesi', s.name + (Math.random() < .5 ? ' "Anne" dedi!' : ' "Baba" dedi!')); }
    } else if ((s.age === 'child' || s.age === 'teen') && !s.away && s.schoolDay !== day() && hour >= 8 && hour < 10) schoolGo(s);
  }
}
