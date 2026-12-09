'use strict';
// ───── Karakter seçenekleri ─────
const SKINS = ['#ffe0c7','#f6caa4','#e8b088','#cf8f65','#a86d48','#7d4e32'];
const HAIR_COLORS = ['#15100e','#3b2417','#6b3f23','#9a6a3a','#c9953f','#ecd08a','#a93b22','#8a8a8a','#d45a9a','#4a5fc1'];
const EYE_COLORS = ['#2b1b12','#6b4226','#3f7d4f','#3a6ea8','#6c7a86'];
const CLOTH_COLORS = ['#1d1d22','#f5f2ec','#c1121f','#ff7eb6','#7b4bd1','#2456a6','#4aa3df','#2a8c63','#f4b400','#a0673d','#8a8f98','#f4d9c0'];
const HAIR_STYLES = ['Uzun','Dalgalı','Küt','Topuz','At kuyruğu','Kısa','Kıvırcık','Yana taralı','Kazınmış','Kel'];
const BEARDS = ['Yok','Bıyık','Kirli sakal','Top sakal','Tam sakal'];
const GLASSES = ['Yok','Yuvarlak','Kare','Güneş'];
const BROWS = ['İnce','Normal','Kalın'];
const LIPS = ['Doğal','Pembe','Kırmızı','Mercan'];
const BODIES = ['İnce','Normal','Dolgun','Atletik'];
const TOPS = ['Tişört','Kazak','Kapüşonlu','Gömlek','Ceket','Askılı','Elbise','Gece elbisesi'];
const BOTTOMS = ['Pantolon','Şort','Etek','Uzun etek','Eşofman'];
const SHOES = ['Spor','Bot','Topuklu','Babet','Terlik'];
const HATS = ['Yok','Bere','Noel şapkası','Şapka','Taç','Fiyonk'];
const TRAITS = {
  'Neşeli':'Eğlencesi yavaş azalır.', 'Sosyal':'Sohbetlerden daha çok keyif alır.', 'Çalışkan':'İşten %15 fazla kazanır.',
  'Titiz':'Temizliği yavaş azalır.', 'Uykucu':'Uyuyunca daha hızlı dinlenir.', 'Hayvansever':'Hayvanlarla bağı hızlı güçlenir.', 'Romantik':'Eşiyle sevgisi hızlı artar.'
};
const NEEDS = {hunger:['🍔','Açlık',4], energy:['⚡','Enerji',3.4], bladder:['🚽','Tuvalet',4.6], hygiene:['🛁','Temizlik',2.4], fun:['🎮','Eğlence',3.2], social:['💬','Sosyal',2.8]};
const SKILLS = {cook:'🍳 Yemek', charisma:'🗣️ Karizma', logic:'🧠 Mantık', art:'🎨 Sanat', fit:'💪 Spor'};

// ───── Eşya etkinlikleri: dur = oyun dakikası ─────
const A = (n,e,dur,fx,o={}) => Object.assign({n,e,dur,fx}, o);
const ACTS = {
  bread:A('Ekmek peynir (bedava)','🍞',20,{hunger:22}),
  snack:A('Atıştır','🥪',20,{hunger:28},{cost:5}),
  cook:A('Yemek pişir','🍳',50,{hunger:60,fun:6},{cost:15,skill:['cook',20]}),
  feast:A('Aile sofrası kur','🍲',80,{},{cost:50,skill:['cook',35],feast:true,min:2}),
  coffee:A('Kahve yap','☕',10,{energy:14,bladder:-8},{cost:4}),
  eat:A('Masada ye','🍽️',30,{hunger:35,social:8},{cost:8,pose:'sit'}),
  sleep:A('Uyu','😴',480,{energy:110},{pose:'lie',until:'energy'}),
  nap:A('Kestir','💤',90,{energy:30},{pose:'lie'}),
  baby:A('Bebek yap','👶',24,{fun:25,social:30},{pose:'lie',baby:true}),
  toilet:A('Tuvaleti kullan','🚽',10,{bladder:100},{pose:'sit'}),
  shower:A('Duş al','🚿',20,{hygiene:90},{pose:'in'}),
  bath:A('Köpük banyosu','🛁',45,{hygiene:100,fun:22,energy:5},{pose:'sit'}),
  wash:A('Elini yüzünü yıka','🧼',8,{hygiene:15}),
  sit:A('Otur dinlen','🛋️',45,{energy:12,fun:6},{pose:'sit'}),
  tv:A('Televizyon izle','📺',60,{fun:38},{pose:'sit'}),
  game:A('Oyun oyna','🕹️',60,{fun:50,energy:-5},{skill:['logic',12]}),
  work_pc:A('Evden ek iş yap','💻',90,{fun:-12},{skill:['logic',18],earn:[60,'logic']}),
  read:A('Kitap oku','📖',60,{fun:18},{skill:['logic',24]}),
  paint:A('Resim yap','🖌️',90,{fun:28},{skill:['art',30],earn:[35,'art']}),
  music:A('Müzik dinle','🎵',30,{fun:22}),
  dance:A('Dans et','💃',30,{fun:32,energy:-8},{skill:['fit',8]}),
  mirror:A('Konuşma pratiği','🗣️',45,{fun:6},{skill:['charisma',26]}),
  look:A('Görünüşünü değiştir','👗',0,{},{open:'creator'}),
  run:A('Koşu bandı','🏃',40,{fun:10,energy:-18,hygiene:-20},{skill:['fit',30]}),
  water:A('Çiçeği sula','💧',10,{fun:8}),
  deco:A('Ağacı süsle','✨',0,{},{open:'tree'}),
  admire:A('Ağacı seyret','🎄',20,{fun:24,social:6}),
  gift:A('Hediye paketi aç','🎁',10,{fun:20},{daily:'gift'}),
  warm:A('Şömine başında ısın','🔥',30,{energy:10,fun:18},{skill:['charisma',4]}),
  snowman:A('Kardan adamla oyna','⛄',20,{fun:26,hygiene:-4}),
  makeup:A('Makyaj yap','💄',20,{fun:25,hygiene:10},{skill:['charisma',10]}),
  cuddle:A('Ayıcığa sarıl','🧸',15,{fun:18,social:14,energy:5}),
  petfood:A('Mama koy','🥣',10,{},{cost:10,petfood:true}),
  swing:A('Salıncakta sallan','🎠',30,{fun:40}),
  bench:A('Bankta otur','🌳',30,{energy:10,fun:12},{pose:'sit'}),
  fountain:A('Dilek tut','⛲',10,{fun:15},{daily:'wish'}),
  order:A('Pasta ve kahve','🍰',25,{hunger:30,energy:15,fun:15},{cost:20,pose:'sit'})
};
const BABY_ACTS = {
  feed:A('Biberon ver','🍼',15,{hunger:70},{cost:4}), diaper:A('Altını değiştir','🧷',10,{hygiene:100}),
  love:A('Kucakla sev','🤗',15,{fun:50,social:50}), lull:A('Ninni söyle','🎶',20,{energy:70}),
  play:A('Oyuncakla oyna','🧸',20,{fun:70,social:30,energy:-10}), bathe:A('Banyo yaptır','🛁',20,{hygiene:100,fun:15})
};

// ───── Eşya kataloğu ─────
// boxes: [x,y,z,w,d,h,renk]  (x,y kare birimi; z,h yükseklik)
const legs = (w,d,h,c) => [[.08,.08,0,.1,.1,h,c],[w-.18,.08,0,.1,.1,h,c],[.08,d-.18,0,.1,.1,h,c],[w-.18,d-.18,0,.1,.1,h,c]];
const bed = (w,c,s) => [[0,0,0,w,2,.25,'#8d6240'],[0,0,.25,w,.15,.65,'#8d6240'],[.05,.15,.25,w-.1,1.8,.2,'#f2f0ea'],[.05,.75,.45,w-.1,1.2,.08,c],[.15,.25,.45,s,.42,.14,'#fff'],...(w>1?[[w-s-.15,.25,.45,s,.42,.14,'#fff']]:[])];
const sofa = (w,c) => [[0,.05,0,w,.9,.3,c],[0,0,.3,w,.25,.55,c],[0,.25,.3,.16,.7,.22,c],[w-.16,.25,.3,.16,.7,.22,c],[.18,.28,.3,w-.36,.65,.09,'#ffffff38']];
const O = (cat,n,price,w,d,boxes,acts,o={}) => Object.assign({cat,n,price,w,d,boxes,acts}, o);
const OBJECTS = {
  bed1:O('Yatak','Tek kişilik yatak',180,1,2,bed(1,'#4aa3df',.7),['sleep','nap'],{seat:[.5,.75,.5]}),
  bed2:O('Yatak','Çift kişilik yatak',350,2,2,bed(2,'#c1566b',.65),['sleep','nap','baby'],{seat:[1,.75,.5],cap:2}),
  bed3:O('Yatak','Lüks yatak',900,2,2,bed(2,'#7b4bd1',.7),['sleep','nap','baby'],{seat:[1,.75,.5],cap:2,boost:1.35}),
  crib:O('Yatak','Beşik',150,1,1,[[.1,.1,0,.8,.8,.2,'#e8c39e'],[.1,.1,.2,.8,.08,.4,'#fff'],[.1,.1,.2,.08,.8,.4,'#fff'],[.82,.1,.2,.08,.8,.4,'#fff'],[.18,.18,.2,.64,.64,.08,'#bfe3ff'],[.1,.82,.2,.8,.08,.4,'#fff']],[],{crib:true}),
  fridge:O('Mutfak','Buzdolabı',250,1,1,[[.08,.08,0,.84,.84,1.5,'#dfe5ea'],[.14,.92,.9,.06,.03,.4,'#8a929a'],[.14,.92,.25,.06,.03,.45,'#8a929a']],['bread','snack','coffee']),
  stove:O('Mutfak','Ocak ve fırın',280,1,1,[[.05,.05,0,.9,.9,.7,'#c9ced4'],[.12,.12,.7,.76,.76,.04,'#333'],[.2,.2,.74,.2,.2,.02,'#e8553e'],[.6,.55,.74,.2,.2,.02,'#e8553e'],[.2,.95,.15,.6,.02,.35,'#444']],['cook','feast','coffee']),
  counter:O('Mutfak','Tezgâh',90,1,1,[[.05,.05,0,.9,.9,.68,'#e6d3b3'],[0,0,.68,1,1,.08,'#7a5c44']],['snack','coffee']),
  table:O('Mutfak','Yemek masası',160,2,1,[...legs(2,1,.6,'#6e4a30'),[0,0,.6,2,1,.09,'#a8744c'],[.4,.35,.69,.25,.25,.06,'#fff'],[1.3,.35,.69,.25,.25,.06,'#fff']],['eat'],{seat:[1,1.1,.2],cap:2}),
  chair:O('Mutfak','Sandalye',40,1,1,[[.25,.25,0,.5,.5,.38,'#a8744c'],[.25,.25,.38,.5,.1,.5,'#8d5f3d']],['sit'],{seat:[.5,.55,.35]}),
  toilet:O('Banyo','Klozet',90,1,1,[[.25,.2,0,.5,.62,.4,'#f7f9fb'],[.2,.08,0,.6,.2,.85,'#e9eef2'],[.3,.36,.4,.4,.38,.03,'#b9d9ee']],['toilet'],{seat:[.5,.55,.35]}),
  shower:O('Banyo','Duş kabini',200,1,1,[[.05,.05,0,.9,.9,.1,'#e9eef2'],[.05,.05,.1,.08,.08,1.7,'#9aa4ad'],[.05,.05,1.7,.35,.08,.06,'#9aa4ad'],[.05,.87,.1,.9,.05,1.5,'#a8dcff55'],[.87,.05,.1,.05,.9,1.5,'#a8dcff55']],['shower'],{seat:[.55,.55,.1]}),
  tub:O('Banyo','Küvet',420,2,1,[[.05,.08,0,1.9,.84,.5,'#f7f9fb'],[.18,.2,.5,1.64,.6,.03,'#9fd3f5'],[.3,.25,.53,.3,.3,.1,'#fff'],[1.3,.45,.53,.35,.3,.12,'#fff']],['bath'],{seat:[1,.5,.2]}),
  sink:O('Banyo','Lavabo',80,1,1,[[.4,.3,0,.2,.2,.6,'#e9eef2'],[.2,.15,.6,.6,.55,.15,'#f7f9fb'],[.28,.25,.75,.44,.35,.02,'#9fd3f5'],[.25,.08,1,.5,.04,.55,'#bfe9ff']],['wash','mirror']),
  sofa:O('Salon','Koltuk',220,2,1,sofa(2,'#4f8f8b'),['sit','nap'],{seat:[1,.62,.34],cap:2}),
  sofa2:O('Salon','Büyük koltuk',420,3,1,sofa(3,'#b5654f'),['sit','nap'],{seat:[1.5,.62,.34],cap:3}),
  tv:O('Salon','Televizyon',300,2,1,[[.2,.3,0,1.6,.4,.35,'#5b4433'],[.3,.42,.35,1.4,.12,.85,'#15171c'],[.38,.54,.43,1.24,.02,.69,'#3f78b5']],['tv']),
  console:O('Salon','Oyun konsolu',380,1,1,[[.1,.2,0,.8,.55,.35,'#333a46'],[.2,.35,.35,.6,.1,.6,'#15171c'],[.26,.45,.4,.48,.02,.48,'#7b4bd1'],[.35,.6,.35,.3,.1,.05,'#e8577a']],['game']),
  computer:O('Salon','Bilgisayar masası',500,1,1,[...legs(1,1,.55,'#444'),[0,0,.55,1,1,.07,'#c99a6b'],[.2,.2,.62,.6,.08,.5,'#15171c'],[.25,.28,.67,.5,.02,.38,'#59c1a8'],[.25,.55,.62,.5,.25,.03,'#ddd']],['work_pc','game']),
  books:O('Salon','Kitaplık',180,1,1,[[.1,.1,0,.8,.45,1.5,'#8d6240'],...[.2,.65,1.1].flatMap(z=>[[.15,.52,z,.2,.05,.3,'#c1121f'],[.37,.52,z,.15,.05,.34,'#2456a6'],[.55,.52,z,.28,.05,.26,'#f4b400']])],['read']),
  radio:O('Salon','Müzik seti',120,1,1,[[.15,.25,0,.7,.5,.4,'#5b4433'],[.2,.35,.4,.6,.3,.3,'#c1566b'],[.28,.65,.46,.16,.02,.18,'#222'],[.56,.65,.46,.16,.02,.18,'#222']],['music','dance']),
  easel:O('Hobi','Resim sehpası',160,1,1,[[.2,.4,0,.07,.07,1.1,'#8d6240'],[.72,.4,0,.07,.07,1.1,'#8d6240'],[.15,.42,.5,.7,.08,.7,'#fff'],[.3,.5,.75,.2,.02,.25,'#4aa3df'],[.5,.5,.65,.2,.02,.2,'#e8577a']],['paint']),
  tread:O('Hobi','Koşu bandı',450,1,2,[[.15,.1,0,.7,1.8,.18,'#333'],[.2,.2,.18,.6,1.6,.02,'#777'],[.15,.1,.18,.08,.08,.9,'#999'],[.77,.1,.18,.08,.08,.9,'#999'],[.15,.1,1.05,.7,.15,.15,'#222']],['run']),
  wardrobe:O('Hobi','Gardırop',140,1,1,[[.08,.1,0,.84,.55,1.6,'#b88a63'],[.48,.65,.1,.04,.02,1.4,'#7a5539'],[.38,.65,.8,.05,.03,.2,'#ffd166'],[.57,.65,.8,.05,.03,.2,'#ffd166']],['look']),
  plant:O('Dekor','Saksı bitkisi',35,1,1,[[.3,.3,0,.4,.4,.35,'#c0673f']],['water'],{art:'plant'}),
  lamp:O('Dekor','Lambader',60,1,1,[[.35,.35,0,.3,.3,.06,'#444'],[.47,.47,.06,.06,.06,1.2,'#666'],[.25,.25,1.2,.5,.5,.35,'#ffe39a']],[]),
  rug:O('Dekor','Halı',70,2,2,[[.1,.1,0,1.8,1.8,.02,'#c1566b'],[.35,.35,.02,1.3,1.3,.01,'#f2d6b3'],[.7,.7,.03,.6,.6,.01,'#c1566b']],['dance'],{flat:true}),
  tree:O('Yılbaşı','Yılbaşı ağacı',100,1,1,[],['deco','admire'],{art:'tree'}),
  gifts:O('Yılbaşı','Hediye yığını',45,1,1,[[.1,.35,0,.45,.45,.35,'#c1121f'],[.29,.35,.35,.07,.45,.02,'#ffd166'],[.55,.15,0,.35,.35,.5,'#2a8c63'],[.69,.15,.5,.07,.35,.02,'#fff'],[.55,.6,0,.3,.3,.25,'#7b4bd1']],['gift']),
  fireplace:O('Yılbaşı','Şömine',260,2,1,[[0,.05,0,2,.55,1.05,'#a3503a'],[0,0,1.05,2,.7,.12,'#f1e6d2'],[.45,.6,0,1.1,.03,.7,'#1d1412'],[.25,.62,.7,.18,.03,.3,'#c1121f'],[1.55,.62,.7,.18,.03,.3,'#2a8c63']],['warm'],{art:'fire'}),
  snowman:O('Yılbaşı','Kardan adam',55,1,1,[],['snowman'],{art:'snowman'}),
  candy:O('Yılbaşı','Dev baston şeker',30,1,1,[],[],{art:'candy'}),
  petbed:O('Hayvan','Pati yatağı',50,1,1,[[.1,.1,0,.8,.8,.14,'#7a5539'],[.2,.2,.14,.6,.6,.06,'#f2c9a0']],[]),
  bowl:O('Hayvan','Mama kabı',20,1,1,[[.3,.3,0,.4,.4,.14,'#e8577a'],[.36,.36,.14,.28,.28,.03,'#8d5a2b']],['petfood']),
  pinkbed:O('Pembe','Prenses yatağı',420,2,2,[...bed(2,'#ff7eb6',.65),[0,0,0,.1,.1,1.7,'#ffd3e2'],[1.9,0,0,.1,.1,1.7,'#ffd3e2'],[0,0,1.6,2,.5,.12,'#ff9ec4']],['sleep','nap','baby'],{seat:[1,.75,.5],cap:2,boost:1.2}),
  pinksofa:O('Pembe','Pembe koltuk',240,2,1,sofa(2,'#ff7eb6'),['sit','nap'],{seat:[1,.62,.34],cap:2}),
  vanity:O('Pembe','Makyaj masası',180,1,1,[...legs(1,1,.5,'#fff'),[.05,.15,.5,.9,.6,.1,'#ff9ec4'],[.2,.18,.6,.6,.06,.8,'#fff'],[.27,.24,.68,.46,.02,.64,'#cdeeff'],[.15,.55,.6,.1,.1,.2,'#c1121f'],[.7,.55,.6,.12,.12,.14,'#9b5de5']],['makeup','mirror']),
  heartrug:O('Pembe','Kalpli halı',60,2,2,[[.1,.1,0,1.8,1.8,.02,'#ffd3e2'],[.4,.7,.02,.7,.7,.01,'#ff5c93'],[.7,.4,.02,.7,.7,.01,'#ff5c93'],[.7,.7,.03,.65,.65,.01,'#ff5c93']],['dance'],{flat:true}),
  flowers:O('Pembe','Çiçek vazosu',30,1,1,[[.35,.35,0,.3,.3,.45,'#cdeeff']],['water'],{art:'flowers'}),
  teddy:O('Pembe','Dev ayıcık',90,1,1,[],['cuddle'],{art:'teddy'}),
  pinklamp:O('Pembe','Pembe lambader',55,1,1,[[.35,.35,0,.3,.3,.06,'#fff'],[.47,.47,.06,.06,.06,1.2,'#fff'],[.25,.25,1.2,.5,.5,.35,'#ff9ec4']],[]),
  pinkcloset:O('Pembe','Pembe gardırop',160,1,1,[[.08,.1,0,.84,.55,1.6,'#ff9ec4'],[.48,.65,.1,.04,.02,1.4,'#c1566b'],[.38,.65,.8,.05,.03,.2,'#fff'],[.57,.65,.8,.05,.03,.2,'#fff']],['look']),
  pinktree:O('Pembe','Pembe yılbaşı ağacı',120,1,1,[],['deco','admire'],{art:'pinktree'}),
  // yalnız mahallede
  ptree:O('-','Ağaç',0,1,1,[],[],{art:'ptree'}),
  swing:O('-','Salıncak',0,2,1,[[.1,.4,0,.1,.1,1.6,'#c1121f'],[1.8,.4,0,.1,.1,1.6,'#c1121f'],[.1,.4,1.6,1.8,.1,.1,'#c1121f'],[.75,.44,.5,.05,.03,1.1,'#666'],[1.2,.44,.5,.05,.03,1.1,'#666'],[.7,.3,.45,.6,.35,.08,'#f4b400']],['swing'],{seat:[1,.5,.5]}),
  bench:O('-','Bank',0,2,1,[...legs(2,1,.3,'#444'),[0,.2,.3,2,.7,.1,'#a8744c'],[0,.15,.4,2,.12,.5,'#8d5f3d']],['bench'],{seat:[1,.6,.35],cap:2}),
  fountain:O('-','Süs havuzu',0,2,2,[[.1,.1,0,1.8,1.8,.35,'#c9ced4'],[.25,.25,.35,1.5,1.5,.02,'#7cc6f2'],[.85,.85,.35,.3,.3,.7,'#c9ced4'],[.65,.65,1.05,.7,.7,.12,'#dfe5ea']],['fountain']),
  cafebar:O('-','Kafe tezgâhı',0,3,1,[[0,.1,0,3,.8,.85,'#6e4a30'],[0,0,.85,3,1,.1,'#e6d3b3'],[.3,.3,.95,.4,.4,.45,'#c1121f'],[1.4,.4,.95,.3,.3,.2,'#fff'],[2.2,.4,.95,.5,.3,.3,'#f7c8d8']],['order']),
  cafetable:O('-','Kafe masası',0,1,1,[[.45,.45,0,.1,.1,.6,'#444'],[.15,.15,.6,.7,.7,.06,'#f1e6d2'],[.35,.35,.66,.12,.12,.16,'#fff']],['order'],{seat:[.5,1,.2]})
};
const SHOP_CATS = ['Yılbaşı','Pembe','Yatak','Mutfak','Banyo','Salon','Hobi','Dekor','Hayvan','Yapı'];
const LOTS = {
  park:{n:9,floor:'#6fae5a',outdoor:true,name:'Park',objs:[['ptree',0,0],['ptree',3,0],['ptree',8,0],['ptree',0,4],['ptree',0,8],['fountain',3,3],['swing',6,1],['bench',1,2],['bench',5,7],['plant',8,8]]},
  cafe:{n:8,floor:'#d9b98c',wall:'#7d4f5c',name:'Kafe',objs:[['cafebar',1,0],['cafetable',1,3],['cafetable',4,3],['cafetable',2,5],['cafetable',5,5],['plant',0,0],['plant',7,0],['radio',7,3],['tree',6,0]]}
};
const ROOM_FLOORS = {yatak:'#c99a76', mutfak:'#e6ddd0', salon:'#b98a5e', banyo:'#a9cfe0', hobi:'#a8c49a'};
const ROOM_NAMES = {yatak:'Yatak odası', mutfak:'Mutfak', salon:'Salon', banyo:'Banyo', hobi:'Hobi odası'};
const WALLS = ['#f3d9df','#ff9ec4','#e9d8c3','#c9dbe8','#d9c4e0','#cfe0c3','#f1b8b8','#8e3b46','#2f4a6b','#3f6b57'];
const FLOORS = ['#f4a8c4','#ffd3e2','#c99a76','#a9cfe0','#a8c49a','#b98a5e','#8d5f3d','#e6ddd0','#9fb2bd','#7b9c78','#c07a74','#5f6672'];

// ───── Yılbaşı süsleri ─────
const ORNAMENTS = {
  red:['Kırmızı top',5,'ball','#e63946'], gold:['Altın top',5,'ball','#f4b400'], blue:['Mavi top',5,'ball','#3a86ff'], pink:['Pembe top',5,'ball','#ff7eb6'], silver:['Gümüş top',5,'ball','#dfe5ea'], purple:['Mor top',5,'ball','#9b5de5'],
  star:['Tepe yıldızı',20,'emoji','⭐'], angel:['Melek',20,'emoji','👼'], bell:['Çan',8,'emoji','🔔'], candy:['Baston şeker',8,'emoji','🍬'], sock:['Çorap',8,'emoji','🧦'], snow:['Kar tanesi',8,'emoji','❄️'],
  deer:['Geyik',10,'emoji','🦌'], santa:['Noel Baba',12,'emoji','🎅'], cookie:['Kurabiye',8,'emoji','🍪'], bow:['Kurdele',6,'emoji','🎀'], heart:['Kalp',10,'emoji','❤️'], gift:['Mini hediye',8,'emoji','🎁'],
  rose:['Pembe pırıltı',6,'ball','#ff9ec4'], rgold:['Rose gold top',7,'ball','#e8a598'], pearl:['İnci top',7,'ball','#fff0f5'],
  unicorn:['Tek boynuz',14,'emoji','🦄'], flamingo:['Flamingo',12,'emoji','🦩'], lolly:['Lolipop',8,'emoji','🍭'], flower:['Pembe çiçek',8,'emoji','🌸'], teddyo:['Ayıcık',10,'emoji','🧸'], crown:['Taç',15,'emoji','👑'], pheart:['Pembe kalp',10,'emoji','💗'], ring:['Yüzük',18,'emoji','💍'], butterfly:['Kelebek',9,'emoji','🦋'],
  lightp:['Pembe ışık',4,'light','#ff7eb6'], light:['Işık',4,'light','#fff3a0'], lightc:['Renkli ışık',4,'light','rainbow']
};

// ───── İşler ─────
const J = (e,n,skill,titles,base,items) => ({e,n,skill,titles,base,items});
const JOBS = {
  chef:J('👩‍🍳','Mutfak','cook',['Bulaşıkçı','Aşçı yardımcısı','Aşçı','Şef','Restoran sahibi'],120,['🍅','🧀','🥬','🍗','🍞','🥚']),
  style:J('💇','Kuaför ve moda','charisma',['Çırak','Kuaför','Stilist','Moda danışmanı','Marka sahibi'],125,['✂️','💄','💅','🪮','👗','👠']),
  tech:J('💻','Yazılım','logic',['Stajyer','Test uzmanı','Programcı','Takım lideri','Teknoloji müdürü'],140,['💾','🖱️','⌨️','🐞','📡','🔋']),
  art:J('🎨','Sanat','art',['Çizer çırağı','İllüstratör','Ressam','Sanat yönetmeni','Ünlü sanatçı'],110,['🖌️','🎨','✏️','📐','🖼️','📷']),
  coach:J('🏋️','Spor','fit',['Salon görevlisi','Antrenör yardımcısı','Antrenör','Baş antrenör','Spor merkezi sahibi'],120,['🏀','⚽','🏐','🥊','🎾','🏓']),
  vet:J('🐾','Veteriner','logic',['Bakıcı','Veteriner teknisyeni','Veteriner','Uzman hekim','Klinik sahibi'],130,['🐶','🐱','💊','🩺','💉','🦴'])
};

// ───── Komşular ve sohbet ─────
const NPCS = [
  {id:'elif',name:'Elif',look:{g:'k',skin:1,hair:1,hairColor:6,top:1,topColor:7,bottom:2,bottomColor:0},likes:'chat'},
  {id:'mert',name:'Mert',look:{g:'e',skin:2,hair:7,hairColor:1,top:2,topColor:5,bottom:0,bottomColor:0,beard:2},likes:'joke'},
  {id:'zeynep',name:'Zeynep',look:{g:'k',skin:0,hair:4,hairColor:4,top:6,topColor:3,glasses:1},likes:'praise'},
  {id:'can',name:'Can',look:{g:'e',skin:3,hair:6,hairColor:0,top:4,topColor:9,bottom:0,bottomColor:5},likes:'joke'},
  {id:'nur',name:'Nur Teyze',look:{g:'k',skin:2,hair:3,hairColor:7,top:1,topColor:4,bottom:3,bottomColor:9,glasses:2},likes:'chat'}
];
// lines: sırayla söylenir (sen, karşıdaki, sen, ...)
const S_ = (n,e,dur,rel,fx,lines,o={}) => Object.assign({n,e,dur,rel,fx,lines}, o);
const SOCIAL = {
  chat:S_('Sohbet et','💬',30,6,{social:28,fun:8},[['Bugün nasıldı?','Yorucuydu ama seni görünce geçti.','Gel anlat bana.','Önce bir kahve yapalım ☕'],['Yılbaşında ne yapalım?','Evde, battaniye altında.','Sıcak çikolata da olsun!','Anlaştık 🤝'],['Dün rüyamda seni gördüm.','Hayırdır, ne yapıyordum?','Son dilim pizzayı yiyordun.','Rüya değil o, plan 😌'],['Hava buz gibi.','Kar yağacak galiba.','Kardan adam yaparız!','Burnu senden olsun.']]),
  joke:S_('Şaka yap','😂',20,7,{social:18,fun:22},[['Buzdolabı neden üşümez?','Neden?','İçi soğuk ama kalbi sıcak.','Bu çok kötüydü 😂'],['Diyete başladım.','Ne zaman?','Bir sonraki öğünden sonra.','Her zamanki gibi yani 🤣'],['Bir sır vereyim mi?','Ver bakalım.','Çoraplarının teki bende.','Hırsız! 😆']]),
  praise:S_('İltifat et','🌸',15,8,{social:15,fun:10},[['Bugün harika görünüyorsun.','Ayy çok tatlısın!'],['Gülüşün çok güzel.','Beni utandırdın 🙈'],['Zevkin gerçekten süper.','Teşekkür ederim, sen de harikasın!']]),
  present:S_('Hediye ver','🎁',15,16,{social:20,fun:15},[['Sana bir şey aldım.','Bana mı? Ne gerek vardı!','Görünce aklıma sen geldin.','Çok sevdim 🥰']],{cost:25}),
  hug:S_('Sarıl','🤗',10,7,{social:30,fun:12},[['Gel buraya.','Sımsıkı sar beni.','Bırakmıyorum.','İyi ki varsın 🤍']],{min:35}),
  kiss:S_('Öp','😘',10,8,{social:30,fun:25},[['Bir öpücük borcun var.','Faiziyle ödüyorum 😘','Bir tane daha alayım.','Sınır yok ❤️'],['Dudağında bir şey kalmış.','Ne kalmış?','Benim öpücüğüm.','Al o zaman 😚']],{spouse:true}),
  dance:S_('Birlikte dans et','💃',30,9,{social:35,fun:35,energy:-8},[['Bu şarkı bizim.','Ayağıma basma ama!','Söz veremem 😅','Olsun, yaklaş.']],{spouse:true}),
  movie:S_('Film gecesi yap','🍿',90,12,{social:45,fun:50},[['Hangi filmi açalım?','Sen seç, ben sana sarılayım.','Yine uyuyacaksın.','Omzunda uyumak serbest mi? 🥱']],{spouse:true}),
  deep:S_('Derin sohbet','🌙',45,14,{social:50,fun:25},[],{spouse:true}),
  play:S_('Oyun oyna','🧸',30,8,{social:30,fun:35},[['Saklambaç oynayalım mı?','Evet! Ben saklanıyorum!','Bir, iki, üç...','Bulamazsın ki 🙈']],{kid:true}),
  teach:S_('Ders çalıştır','📚',45,5,{social:15,fun:-6},[['İki kere üç?','Altı!','Aferin sana!','Dondurma hak ettim mi? 🍦']],{kid:true,teach:true})
};
// Yalnız eşler arası "İltifat et"
const FLIRTY = [
  ['O kazak sana çok yakışmış.','Teşekkür ederim 🥰','Çıkarınca daha da yakışır bence 😏','Terbiyesiz! ...Kapıyı kapat.'],
  ['Bu akşam erken yatalım mı?','Uykun mu geldi?','Hiç gelmedi 😏','Hımm... ışığı sen kapat.'],
  ['Arkanı dönünce aklım gidiyor.','Gözlerin nereye bakıyor senin?','Manzaraya 👀','Bakmak serbest, devamı akşama 😘'],
  ['Duşta su tasarrufu yapalım diyorum.','Ne kadar çevrecisin 😏','Gezegen için her şey.','Havlular senden o zaman.'],
  ['Dudakların suç unsuru.','Şikâyetçi misin?','Delili yakından incelemem lazım.','İnceleme uzun sürebilir 🔥'],
  ['Yorgan çok geniş, üşüyorum.','Isıtıcı açayım mı?','Ben sıcaklığı senden alırım.','Bu gece uyku yok anlaşılan 😏']
];

// Eşler arası derin sohbet: sırayla söylenir
const DEEP = [
  ['Seni ilk gördüğüm anı hatırlıyor musun?','Nasıl unuturum.','O an içimden "işte bu" dedim.','Ben de gözümü alamamıştım.','İyi ki o gün oradaymışım.','İyi ki hayatımdasın.','Seninle her yer ev.','Seni çok seviyorum 🤍'],
  ['On yıl sonra bizi hayal et.','Aynı koltuk, biraz daha kırışık.','Yine aynı şeye gülüyoruz.','Çocuklar bize "yine mi" diyor.','Ben yine sana bakıp kalıyorum.','Ben de yine kızarıyorum.','Anlaştık o zaman, hep beraber.','Hep. 🤍'],
  ['Seni en çok ne korkutuyor?','Bir gün sıradanlaşmak.','Seninle sıradan bir gün bile güzel.','Peki ya sen?','Sana yeterince söyleyememek.','Neyi?','Ne kadar şanslı olduğumu.','Gel buraya, ağlatacaksın beni 🥹'],
  ['Bana kızdığında bile seviyor musun?','O zaman daha çok.','Nasıl yani?','Kızıyorsam, umursuyorum demek.','Bu güzel cevaptı.','Çalıştım biraz.','Yalancı 😄','Tamam, içimden geldi.'],
  ['Bu hayatta iyi ki dediğin ne?','Tek bir şey mi?','Tek.','Sen.','...','Neden sustun?','Cevabın çok güzeldi.','Sorunun cevabı belliydi zaten 🤍']
];
// Bebek yaparken
const BABY_TALK = [
  ['Çok güzelsin...','Sen de çok yakışıklısın 😳','Seksiliğin başımı döndürüyor.','Konuşma, yaklaş 😏','Işığı kapatayım mı?','Kapat... ama sen gitme 🔥'],
  ['Gözlerimi senden alamıyorum.','Alma zaten 😏','Çok seksisin.','Terbiyesiz... devam et.','Bu gece uyumak yok.','Söz mü? 🔥'],
  ['Kokun aklımı alıyor.','Daha yakından kokla o zaman.','Seni çok istiyorum.','Ben de seni 😘','Minik bir sen olsa...','Hadi o zaman, hayal kalmasın 💕'],
  ['Dünyanın en güzel kadını.','Bir de en şanslısı.','Dudakların...','Sadece bakacak mısın? 😏','Asla.','Kapıyı kilitledin mi? 🙈']
];
const BABY_LINES = {
  feed:[['Acıktı mı benim minnoşum?','Aguu! 🍼'],['Hap hap, aferin sana.','Mmm...']],
  diaper:[['Bu koku da ne böyle?','Hihi 😇'],['Tertemiz oldun işte.','Aguu!']],
  love:[['Gel kucağıma güzelim.','Ihı ❤️'],['Dünyanın en tatlısı sensin.','Agu agu!']],
  lull:[['Dandini dandini dastana...','Hhh... 😴'],['Uyu da büyü bebeğim.','Zzz...']],
  play:[['Cee-e!','Kikiki! 😆'],['Ayıcık geldi, bak!','Aguuu! 🧸']],
  bathe:[['Su ılık, korkma.','Şıp şıp! 🛁'],['Köpükten sakal yaptım sana.','Hihi!']]
};

// ───── Hedefler ─────
const Q = (t,reward,test) => ({t,reward,test});
const QUESTS = [
  Q('Buzdolabından bir şeyler atıştır',50,G=>G.stats.snack>0||G.stats.bread>0),
  Q('Bir yatakta uyu',50,G=>G.stats.sleep>0),
  Q('Eve bir yılbaşı ağacı koy',60,G=>G.objects.some(o=>o.k==='tree'||o.k==='pinktree')),
  Q('Ağaca 10 süs as',100,G=>G.deco.length>=10),
  Q('Bir işe gir ve ilk maaşını al',100,G=>G.stats.work>0),
  Q('Parka git',60,G=>G.stats.park>0),
  Q('Bir komşuyla arkadaş ol (ilişki 40)',120,G=>Object.values(G.rel).some(v=>v>=40)),
  Q('Eşinle bağınız 80 olsun',150,G=>G.love>=80),
  Q('Bir hayvan sahiplen',100,G=>G.pets.length>0),
  Q('Evi daha da büyüt',200,G=>G.size>18),
  Q('Bir bebek dünyaya getir',300,G=>G.stats.births>0),
  Q('İşte terfi al',250,G=>G.stats.promo>0),
  Q('Ağaca 30 süs as',250,G=>G.deco.length>=30),
  Q('Bir yetenekte 5. seviyeye ulaş',300,G=>G.sims.some(s=>Object.values(s.skills).some(v=>v>=500))),
  Q('Bebeğin büyüyüp çocuk olsun',300,G=>G.sims.some(s=>s.born&&s.age!=='baby')),
  Q('Evde 30 eşya olsun',400,G=>G.objects.length>=30),
  Q('Bir meslekte en üst seviyeye çık',1000,G=>G.sims.some(s=>s.job&&s.job.level>=4))
];
