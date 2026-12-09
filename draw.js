'use strict';
const TW = 64, TH = 32, ZH = 34;
const iso = (x,y,z=0) => [(x-y)*TW/2, (x+y)*TH/2 - z*ZH];

function shade(hex, f) {
  const a = hex.length > 7 ? hex.slice(7) : '';
  const n = parseInt(hex.slice(1,7).length === 6 ? hex.slice(1,7) : hex.slice(1).replace(/./g,'$&$&'), 16);
  const c = v => Math.max(0, Math.min(255, Math.round(v*f)));
  return `#${[c(n>>16), c(n>>8&255), c(n&255)].map(v => v.toString(16).padStart(2,'0')).join('')}${a}`;
}
function poly(g, pts, fill) {
  g.beginPath(); pts.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y)); g.closePath(); g.fillStyle = fill; g.fill();
}
function box(g, x,y,z,w,d,h,c) {
  const f = c.length === 4 ? '#' + c.slice(1).replace(/./g,'$&$&') : c;
  poly(g, [iso(x,y+d,z+h), iso(x+w,y+d,z+h), iso(x+w,y+d,z), iso(x,y+d,z)], shade(f,.82));
  poly(g, [iso(x+w,y,z+h), iso(x+w,y+d,z+h), iso(x+w,y+d,z), iso(x+w,y,z)], shade(f,.66));
  poly(g, [iso(x,y,z+h), iso(x+w,y,z+h), iso(x+w,y+d,z+h), iso(x,y+d,z+h)], f);
}
const circle = (g,x,y,r,c) => { g.fillStyle = c; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); };
const oval = (g,x,y,rx,ry,c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,7); g.fill(); };
function line(g, pts, c, w) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y)); g.stroke();
}
function emoji(g, ch, x, y, s) { g.font = `${s}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, x, y); }

// Ağaç gövdesi ve süsleri; (0,0) = ağacın dibi. Süsler: {k,x,y} bu uzayda
function drawTree(g, deco, t, pink) {
  g.fillStyle = '#6b4226'; g.fillRect(-9,-22,18,22);
  const tiers = [[-18,-82,56],[-52,-116,46],[-86,-148,36],[-116,-176,26]];
  tiers.forEach(([b,a,w],i) => {
    poly(g, [[0,a],[w,b],[w*.55,b+5],[0,b+9],[-w*.55,b+5],[-w,b]], (pink ? ['#d8548a','#e66a9c','#f282af','#fb9cc2'] : ['#1f6b45','#24754c','#2a8054','#308c5d'])[i]);
  });
  for (const d of deco) {
    const [, , type, c] = ORNAMENTS[d.k];
    if (type === 'ball') { g.fillStyle = '#ddd'; g.fillRect(d.x-1.5,d.y-8,3,3); circle(g,d.x,d.y,5.5,c); circle(g,d.x-2,d.y-2,1.5,'#ffffffaa'); }
    else if (type === 'light') {
      const col = c === 'rainbow' ? `hsl(${(d.x*37+t*80)%360} 90% 65%)` : c;
      g.globalAlpha = .55 + .45*Math.sin(t*4 + d.x); circle(g,d.x,d.y,6,col); g.globalAlpha = 1; circle(g,d.x,d.y,2.4,col);
    } else emoji(g, c, d.x, d.y, d.k === 'star' ? 28 : 15);
  }
}

function drawArt(g, kind, t, deco) {
  const [cx,cy] = iso(.5,.5,0);
  g.save(); g.translate(cx,cy);
  if (kind === 'tree' || kind === 'pinktree') { oval(g,0,0,24,11,'#00000022'); drawTree(g, deco, t, kind === 'pinktree'); }
  else if (kind === 'flowers') { for (const [x,y] of [[-8,-30],[0,-38],[9,-29],[-2,-26],[6,-42]]) { line(g,[[0,-14],[x,y]],'#3e9a52',1.5); circle(g,x,y,5,'#ff7eb6'); circle(g,x,y,1.8,'#ffe066'); } }
  else if (kind === 'teddy') { const c = '#e8a0b4'; oval(g,0,-14,14,15,c); circle(g,0,-36,12,c); circle(g,-9,-46,5,c); circle(g,9,-46,5,c); oval(g,0,-32,6,4.5,'#fbe3ea'); circle(g,-4,-38,1.5,'#222'); circle(g,4,-38,1.5,'#222'); circle(g,0,-34,1.6,'#6b3a48'); oval(g,-13,-16,5,8,c); oval(g,13,-16,5,8,c); oval(g,-9,-1,8,5,c); oval(g,9,-1,8,5,c); oval(g,0,-12,7,9,'#fbe3ea'); }
  else if (kind === 'plant') { for (const [x,y,r] of [[0,-30,13],[-10,-22,9],[10,-23,10],[3,-40,9]]) circle(g,x,y,r, r>10?'#3e9a52':'#51b366'); }
  else if (kind === 'ptree') { g.fillStyle = '#7a5230'; g.fillRect(-6,-46,12,46); for (const [x,y,r] of [[0,-70,28],[-18,-52,19],[19,-54,20],[2,-94,19]]) circle(g,x,y,r, r>20?'#3f8f4d':'#4ba45a'); }
  else if (kind === 'snowman') { circle(g,0,-14,17,'#fff'); circle(g,0,-38,12,'#fff'); circle(g,0,-56,9,'#fff'); circle(g,-3,-58,1.4,'#222'); circle(g,3,-58,1.4,'#222'); poly(g,[[0,-55],[12,-53],[0,-51]],'#f77f00'); g.fillStyle='#222'; g.fillRect(-9,-70,18,5); g.fillRect(-6,-80,12,11); line(g,[[-10,-46],[10,-46]],'#c1121f',4); }
  else if (kind === 'candy') { line(g,[[-4,0],[-4,-50],[4,-60],[13,-52]],'#fff',8); g.setLineDash([6,8]); line(g,[[-4,0],[-4,-50],[4,-60],[13,-52]],'#c1121f',8); g.setLineDash([]); }
  g.restore();
}

// Eşyayı (x,y) karesine çiz. r=1: x/y eksenleri yer değiştirir
function drawObject(g, k, x, y, r, t=0, deco=[]) {
  const def = OBJECTS[k];
  const boxes = def.boxes.map(([bx,by,bz,w,d,h,c]) => r ? [by,bx,bz,d,w,h,c] : [bx,by,bz,w,d,h,c]);
  for (const [bx,by,bz,w,d,h,c] of boxes) box(g, x+bx, y+by, bz, w, d, h, c);
  if (def.art && def.art !== 'fire') { const [ox,oy] = iso(x,y); g.save(); g.translate(ox,oy); drawArt(g, def.art, t, deco); g.restore(); }
  if (def.art === 'fire') {
    const [fx,fy] = r ? iso(x+.62,y+1,.08) : iso(x+1,y+.62,.08);
    for (let i=0;i<3;i++) { const h = 15 + 6*Math.sin(t*9+i*2); poly(g, [[fx-12+i*8,fy],[fx-6+i*8,fy-h],[fx+i*8,fy+2]], i===1?'#ffd166':'#f77f00'); }
  }
}

// ───── Karakter ─────  (0,0) = ayakların ortası
const CHILD = {baby:.42, child:.68, teen:.88, adult:1};
function drawSim(g, L, x, y, s, o={}) {
  const k = s * (CHILD[o.age] || 1), t = o.t || 0;
  g.save(); g.translate(x,y); g.scale(k * (o.flip ? -1 : 1), k);
  const skin = SKINS[L.skin], hair = HAIR_COLORS[L.hairColor], topC = CLOTH_COLORS[L.topColor], botC = CLOTH_COLORS[L.bottomColor], top = TOPS[L.top], bottom = BOTTOMS[L.bottom];
  const style = HAIR_STYLES[L.hair], male = L.g === 'e', dress = L.top >= 6;
  const bw = [14,16,20,17][L.body] + (male ? 2 : 0);
  const swing = o.walk ? Math.sin(t*11)*7 : 0, bob = o.walk ? Math.abs(Math.cos(t*11))*2 : Math.sin(t*2)*.6;
  const sit = o.sit;
  if (o.head) g.translate(0, 62);
  if (!o.head && !o.noShadow) oval(g, 0, 1, bw+5, 5, '#00000026');
  g.translate(0, -bob);

  // arka saç
  g.fillStyle = hair;
  const long = {'Uzun':34,'Dalgalı':30,'Küt':8}[style];
  if (long) { g.beginPath(); g.moveTo(-19,-76); g.quadraticCurveTo(-27,-50,-19,-62+long); g.quadraticCurveTo(0,-54+long,19,-62+long); g.quadraticCurveTo(27,-50,19,-76); g.fill(); }
  if (style === 'Dalgalı') for (const [hx,hy] of [[-18,-36],[-8,-31],[8,-31],[18,-36],[-21,-50],[21,-50]]) circle(g,hx,hy,7,hair);
  if (style === 'At kuyruğu') { g.beginPath(); g.ellipse(21,-54,7,20,-.35,0,7); g.fill(); }
  if (style === 'Topuz') circle(g,0,-89,10,hair);

  if (!o.head) {
    // bacaklar
    const legC = dress || bottom === 'Etek' || bottom === 'Şort' || bottom === 'Uzun etek' ? skin : botC;
    const feet = sit ? [[-9,-8],[9,-8]] : [[-7+swing*.6,-3],[7-swing*.6,-3]];
    for (const [i,[fx,fy]] of feet.entries()) {
      const hip = [i ? 6 : -6, -24];
      line(g, sit ? [hip,[fx*1.3,-20],[fx,fy]] : [hip,[fx,fy]], legC, male ? 9 : 7.5);
      const sh = SHOES[L.shoes], sc = ['#f2f2f2','#5a3a28','#c1121f','#2b2b33','#e8a0b4'][L.shoes];
      if (sh === 'Bot') line(g, [[fx,fy-7],[fx,fy]], sc, 10);
      oval(g, fx+1, fy+1, 7, 4, sc);
      if (sh === 'Topuklu') line(g, [[fx-4,fy+2],[fx-4,fy+6]], sc, 2);
    }
    // alt giyim
    if (!dress) {
      if (bottom === 'Etek') poly(g, [[-bw*.7,-32],[bw*.7,-32],[bw,-15],[-bw,-15]], botC);
      else if (bottom === 'Uzun etek') poly(g, [[-bw*.7,-32],[bw*.7,-32],[bw,-6],[-bw,-6]], botC);
      else {
        poly(g, [[-bw*.75,-33],[bw*.75,-33],[bw*.7,-22],[-bw*.7,-22]], botC);
        if (bottom === 'Şort') for (const d of [-6,6]) line(g, [[d,-24],[d + (sit?d*.3:0),-18]], botC, 9);
      }
      if (bottom === 'Eşofman') line(g, [[-bw*.7,-31],[bw*.7,-31]], '#ffffff88', 2);
    }
    // gövde
    g.fillStyle = topC;
    g.beginPath(); g.moveTo(-bw*.9,-49); g.quadraticCurveTo(0,-56,bw*.9,-49); g.lineTo(bw*(male?.72:.58),-37); g.lineTo(bw*(male?.75:.74),-28); g.lineTo(-bw*(male?.75:.74),-28); g.lineTo(-bw*(male?.72:.58),-37); g.fill();
    if (dress) {
      const len = top === 'Elbise' ? -16 : -4, wide = top === 'Elbise' ? bw+4 : bw+10;
      poly(g, [[-bw*.65,-34],[bw*.65,-34],[wide,len],[-wide,len]], topC);
      line(g, [[-bw*.62,-34],[bw*.62,-34]], shade(topC,.7), 3);
      if (top === 'Gece elbisesi') for (let i=0;i<9;i++) circle(g, -wide*.7+(i*13)%(wide*1.4), -9-(i*7)%20, 1.1, '#fff8c4');
    }
    if (o.belly > 0) {
      const b = o.belly, rx = 7 + b*(bw*.55), ry = 6 + b*9;
      oval(g, 0, -35 + b*3, rx+1.2, ry+1.2, shade(topC,.72)); oval(g, 0, -35.5 + b*3, rx, ry, topC);
      oval(g, -rx*.3, -39 + b*2, rx*.35, ry*.25, '#ffffff33');
    }
    // kollar
    const sleeveless = top === 'Askılı' || top === 'Gece elbisesi';
    const arm = o.wave ? [[bw*.85,-46],[bw+10,-54],[bw+9,-66+Math.sin(t*10)*3]] : null;
    for (const d of [-1,1]) {
      const pts = d > 0 && arm ? arm : [[d*bw*.85,-46],[d*(bw+4),-35],[d*(bw+3)+(sit?-d*7:d*swing*.5),-26]];
      line(g, pts, skin, 6);
      if (!sleeveless) line(g, top === 'Tişört' || top === 'Elbise' ? pts.slice(0,2) : pts.map((p,i) => i===2 ? [p[0]*.97,p[1]-3] : p), topC, 8);
      circle(g, pts[2][0], pts[2][1], 3.6, skin);
    }
    if (top === 'Kazak') { line(g, [[-bw*.6,-30],[bw*.6,-30]], shade(topC,.8), 4); line(g, [[-bw*.5,-41],[-bw*.2,-37],[bw*.1,-41],[bw*.4,-37]], '#ffffff99', 2); }
    if (top === 'Kapüşonlu') { line(g, [[-8,-50],[0,-43],[8,-50]], shade(topC,.75), 5); line(g, [[-3,-44],[-3,-37]], '#fff', 1.4); line(g, [[3,-44],[3,-37]], '#fff', 1.4); }
    if (top === 'Gömlek') { poly(g, [[-8,-52],[0,-46],[-3,-43]], '#fff'); poly(g, [[8,-52],[0,-46],[3,-43]], '#fff'); for (const by of [-42,-37,-32]) circle(g,0,by,1.2,'#fff'); }
    if (top === 'Ceket') { poly(g, [[-6,-51],[6,-51],[0,-34]], '#f2f2f2'); line(g, [[-6,-51],[0,-34],[6,-51]], shade(topC,.6), 2); }
    // boyun
    g.fillStyle = shade(skin,.9); g.fillRect(-4,-56,8,7);
  }
  // baş
  oval(g, -17, -68, 3.5, 5, skin); oval(g, 17, -68, 3.5, 5, skin);
  oval(g, 0, -69, male ? 17.5 : 17, 18, skin);
  const eye = EYE_COLORS[L.eye], closed = o.closed || (t % 4.3) < .12;
  for (const d of [-1,1]) {
    if (closed) line(g, [[d*7-3,-69],[d*7,-67.5],[d*7+3,-69]], '#3a2a22', 1.4);
    else { oval(g, d*7, -69, 3.6, 4.2, '#fff'); circle(g, d*7, -68.5, 2.7, eye); circle(g, d*7, -68.5, 1.3, '#111'); circle(g, d*7+1, -70, .9, '#fff'); if (!male) line(g, [[d*7-3.5,-72],[d*7+3.5,-72.5],[d*10.8,-74]], '#1c1310', 1.3); }
    oval(g, d*11, -62, 3.6, 2.2, '#ff6b7a44');
  }
  line(g, [[0,-67],[1.5,-62.5],[-.5,-62]], shade(skin,.75), 1.2);
  const lip = [shade(skin,.65),'#d9708a','#c1121f','#e8705a'][L.lips];
  if (male) {
    line(g, o.sad ? [[-5,-55],[0,-57.5],[5,-55]] : [[-5.5,-57],[0,-54.8],[5.5,-57]], lip, 1.8);
    if (!o.sad) line(g, [[-2.5,-52.8],[2.5,-52.8]], shade(skin,.82), 1.2);
  } else {
    const m = o.sad ? -55.5 : -56.5, c = o.sad ? 1.6 : -.4;
    g.fillStyle = lip; g.beginPath(); g.moveTo(-5.5,m+c); g.quadraticCurveTo(-2.8,m-3.2,0,m-1.5); g.quadraticCurveTo(2.8,m-3.2,5.5,m+c); g.quadraticCurveTo(0,m+1,-5.5,m+c); g.fill();
    g.fillStyle = shade(lip,1.12); g.beginPath(); g.moveTo(-5.5,m+c); g.quadraticCurveTo(0,m+1,5.5,m+c); g.quadraticCurveTo(2.5,m+4.2,0,m+4); g.quadraticCurveTo(-2.5,m+4.2,-5.5,m+c); g.fill();
    oval(g, 1.2, m+2.2, 1.3, .7, '#ffffff66');
  }
  if (L.freckles) for (const [fx,fy] of [[-11,-64],[-8,-63],[8,-63],[11,-64]]) circle(g,fx,fy,.7,shade(skin,.7));
  const beard = BEARDS[L.beard];
  if (beard === 'Tam sakal') { g.fillStyle = hair; g.beginPath(); g.moveTo(-16,-63); g.quadraticCurveTo(-14,-46,0,-47); g.quadraticCurveTo(14,-46,16,-63); g.quadraticCurveTo(8,-55,0,-60); g.quadraticCurveTo(-8,-55,-16,-63); g.fill(); line(g,[[-4,-56],[4,-56]],lip,1.8); }
  if (beard === 'Top sakal') oval(g, 0, -51, 6, 4, hair);
  if (beard === 'Kirli sakal') { g.globalAlpha = .28; oval(g, 0, -55, 13, 8, hair); g.globalAlpha = 1; line(g, [[-5,-57],[0,-55],[5,-57]], lip, 1.8); }
  if (beard === 'Bıyık' || beard === 'Top sakal' || beard === 'Tam sakal') line(g, [[-7,-58.5],[0,-60.5],[7,-58.5]], hair, 2.6);
  // ön saç
  g.fillStyle = hair;
  if (style === 'Kıvırcık') for (const [hx,hy,r] of [[-16,-80,8],[-8,-87,9],[2,-89,9],[12,-86,9],[18,-78,7],[-19,-71,6],[20,-69,5],[-4,-83,8],[8,-82,7]]) circle(g,hx,hy,r,hair);
  else if (style === 'Kazınmış') { g.globalAlpha = .55; g.beginPath(); g.ellipse(0,-72,17.4,15.5,0,Math.PI*1.03,Math.PI*1.97); g.fill(); g.globalAlpha = 1; }
  else if (style !== 'Kel') {
    g.beginPath(); g.moveTo(-18,-68); g.bezierCurveTo(-22,-96,22,-96,18,-68);
    if (style === 'Küt') { g.lineTo(15,-79); g.quadraticCurveTo(0,-82,-15,-79); }
    else if (style === 'Yana taralı') { g.quadraticCurveTo(12,-84,-4,-84); g.quadraticCurveTo(-12,-80,-17,-74); }
    else if (style === 'Kısa') { g.quadraticCurveTo(10,-82,0,-81); g.quadraticCurveTo(-10,-82,-18,-68); }
    else { g.quadraticCurveTo(10,-72,2,-82); g.quadraticCurveTo(-8,-70,-18,-68); }
    g.fill();
    if (style === 'Yana taralı') { g.beginPath(); g.ellipse(-4,-86,14,6,-.2,0,7); g.fill(); }
  }
  // kaşlar: ortası kalın, uçları ince
  for (const d of [-1,1]) {
    const th = [1.3,2.1,3.2][L.brow];
    g.fillStyle = shade(hair, .65); g.beginPath(); g.moveTo(d*3.2,-74.8); g.quadraticCurveTo(d*7,-78.8,d*11.8,-75.2); g.quadraticCurveTo(d*7,-78.8+th,d*3.2,-74.8+th*.8); g.fill();
  }
  const gl = GLASSES[L.glasses];
  if (gl !== 'Yok') {
    for (const d of [-1,1]) {
      g.beginPath(); if (gl === 'Kare') g.rect(d*7-5.5,-73,11,8); else g.arc(d*7,-69,5.8,0,7);
      if (gl === 'Güneş') { g.fillStyle = '#16161ddd'; g.fill(); }
      g.strokeStyle = '#2b2b33'; g.lineWidth = 1.4; g.stroke();
    }
    line(g, [[-1.5,-70],[1.5,-70]], '#2b2b33', 1.4);
  }
  const hat = HATS[L.hat];
  if (hat === 'Bere') { g.fillStyle = '#c1566b'; g.beginPath(); g.ellipse(0,-80,19,14,0,Math.PI,0); g.fill(); circle(g,0,-95,5,'#fff'); }
  if (hat === 'Noel şapkası') { poly(g, [[-18,-82],[2,-108],[26,-86],[17,-82]], '#c1121f'); line(g, [[-18,-82],[17,-82]], '#fff', 6); circle(g,26,-86,4.5,'#fff'); }
  if (hat === 'Şapka') { g.fillStyle = '#2456a6'; g.beginPath(); g.ellipse(0,-81,18,12,0,Math.PI,0); g.fill(); line(g, [[0,-81],[25,-80]], '#2456a6', 4); }
  if (hat === 'Taç') poly(g, [[-12,-84],[-15,-98],[-6,-90],[0,-101],[6,-90],[15,-98],[12,-84]], '#ffd166');
  if (hat === 'Fiyonk') { poly(g, [[10,-86],[0,-93],[1,-80]], '#e8577a'); poly(g, [[10,-86],[20,-93],[19,-80]], '#e8577a'); circle(g,10,-86,3,'#c1566b'); }
  g.restore();
}

function drawPet(g, p, x, y, t, moving, flip) {
  g.save(); g.translate(x,y); g.scale(flip ? -1 : 1, 1);
  const c = p.color, d = shade(c,.75), dog = p.type === 'dog', s = moving ? Math.sin(t*14)*3 : 0;
  oval(g,0,1,16,5,'#00000026');
  for (const [lx,off] of [[-9,s],[-3,-s],[5,s],[11,-s]]) line(g, [[lx,-9],[lx+off,-1]], d, 4);
  oval(g,0,-13,14,9,c);
  line(g, dog ? [[-13,-16],[-20,-24+Math.sin(t*8)*3]] : [[-13,-14],[-21,-18],[-19,-30+Math.sin(t*3)*3]], c, 4);
  circle(g,13,-23,9.5,c);
  if (dog) { oval(g,7,-26,3.5,8,d); oval(g,20,-25,3.5,8,d); oval(g,18,-20,5,4,shade(c,1.15)); circle(g,21,-21,1.8,'#222'); }
  else { poly(g,[[5,-28],[7,-39],[13,-31]],c); poly(g,[[14,-31],[20,-39],[21,-27]],c); circle(g,19,-21,1.2,'#e8577a'); line(g,[[18,-20],[27,-21]],'#fff9',.7); line(g,[[18,-19],[26,-16]],'#fff9',.7); }
  circle(g,11,-25,1.7,'#1b1b1b'); circle(g,18,-25,1.7,'#1b1b1b');
  g.restore();
}
