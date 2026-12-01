// ===== Процедурная пиксель-арт графика: фоны веков и бойцы =====
const W = 480, H = 270, GY = 228;
function rng(seed){ let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function RC(c,x,y,w,h,col){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function LN(c,x0,y0,x1,y1,w,col){
  c.fillStyle = col; const dx = x1-x0, dy = y1-y0, n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + dx*i/n - w/2), Math.round(y0 + dy*i/n - w/2), w, w);
}
function DISC(c,cx,cy,r,col){ c.fillStyle = col; for (let y = -r; y <= r; y++){ const w = Math.floor(Math.sqrt(r*r - y*y)); c.fillRect(Math.round(cx-w), Math.round(cy+y), w*2+1, 1); } }
function mix(a,b,t){ const pa = parseInt(a.slice(1),16), pb = parseInt(b.slice(1),16); const f = s => Math.round(((pa>>s)&255)*(1-t) + ((pb>>s)&255)*t);
  return '#' + [16,8,0].map(s => f(s).toString(16).padStart(2,'0')).join(''); }

// --- части сцены ---
function sky(c,top,bot){ const n = 18; for (let i = 0; i < n; i++){ RC(c,0,i*(GY/n),W,GY/n+1, mix(top,bot,i/(n-1))); }
  // дизеринг-границы
  for (let i = 1; i < n; i++){ const y = Math.round(i*GY/n); for (let x = (i%2); x < W; x += 2) RC(c,x,y,1,1, mix(top,bot,(i)/(n-1))); } }
function stars(c,r,n){ for (let i = 0; i < n; i++){ const x = r()*W, y = r()*120; RC(c,x,y,1,1, r() > .8 ? '#fff6c8' : '#bfc6e8'); } }
function hills(c,col,base,amp,per,r){ const ph = r()*10, ph2 = r()*10; for (let x = 0; x < W; x++){ const h = base - (Math.sin(x/per+ph)*amp + Math.sin(x/(per*.43)+ph2)*amp*.4); RC(c,x,h,1,GY-h,col); } }
function pines(c,col,base,r,n,h0,h1){ for (let i = 0; i < n; i++){ const x = r()*W, h = h0 + r()*(h1-h0), w = h*.35; for (let k = 0; k < h; k += 2){ const ww = Math.max(1, w*(k/h)); RC(c,x-ww/2,base-h+k,ww,2,col); } RC(c,x-1,base-2,2,3,col); } }
function hut(c,x,base,w,h,wall,roof,snow){
  RC(c,x,base-h,w,h,wall); for (let y = base-h+3; y < base; y += 4) RC(c,x,y,w,1,mix(wall,'#000000',.35));
  for (let i = 0; i < h*.8; i += 2){ const ww = w+6 - i*(w+6)/(h*1.6); RC(c,x+w/2-ww/2,base-h-i-2,ww,2,roof); }
  if (snow) RC(c,x-2,base-h-h*.8,w+4,2,'#eef6ff');
  RC(c,x+w*.4,base-h*.6,w*.2,h*.6,mix(wall,'#000000',.6)); RC(c,x+w*.12,base-h*.7,3,3,'#f2c14e');
}
function onion(c,cx,top,s,col,cross){ const hl = mix(col,'#ffffff',.4);
  for (let i = 0; i < 9*s; i++){ const t = i/(9*s); const w = Math.sin(Math.min(1, t*1.15)*Math.PI*.9)*4.2*s*(1-t*.1); RC(c,cx-w,top+i+3*s,w*2,1,col); }
  for (let i = 0; i < 3*s; i++) RC(c,cx-(3*s-i)*.5,top+3*s-i,(3*s-i),1,col);
  RC(c,cx-2*s,top+5*s,1,3*s,hl); if (cross){ RC(c,cx,top-3*s,1,5*s,'#e8d48a'); RC(c,cx-1.5*s,top-1*s,3*s,1,'#e8d48a'); } }
function church(c,x,base,s,body,dome,tall){ const w = 18*s, h = (tall||26)*s;
  RC(c,x,base-h,w,h,body); RC(c,x,base-h,w,2,mix(body,'#000',.2));
  RC(c,x+w*.38,base-h*.45,w*.24,h*.45,mix(body,'#000',.55)); RC(c,x+w*.42,base-h*.7,2,4*s,mix(body,'#000',.5));
  RC(c,x+w*.25,base-h-6*s,w*.5,6*s,body); onion(c,x+w/2,base-h-17*s,s,dome,true);
  onion(c,x+3*s,base-h-6*s,s*.55,dome,true); onion(c,x+w-3*s,base-h-6*s,s*.55,dome,true); }
function tower(c,x,base,w,h,col,roof){ RC(c,x,base-h,w,h,col); for (let i = 0; i < w; i += 3) RC(c,x+i,base-h-3,2,3,col);
  for (let i = 0; i < w*.9; i += 1){ const ww = w+4 - i*2.1; if (ww > 1) RC(c,x+w/2-ww/2,base-h-3-i-1,ww,1,roof); } RC(c,x+w*.4,base-h*.7,3,6,mix(col,'#000',.6)); }
function wall(c,y,h,col,kind,tw){ if (kind === 'palisade'){ for (let x = 0; x < W; x += 4){ const hh = h + ((x*7)%5); RC(c,x,y-hh+h,3,hh,col); RC(c,x,y-hh+h,3,2,mix(col,'#fff',.15)); RC(c,x+2,y-hh+h,1,hh,mix(col,'#000',.3)); } }
  else { RC(c,0,y,W,h,col); for (let x = 0; x < W; x += 8) RC(c,x,y-4,5,4,col); RC(c,0,y+h*.5,W,1,mix(col,'#000',.2)); for (let x = 3; x < W; x += 16) RC(c,x,y+h*.3,2,4,mix(col,'#000',.45)); } }
function ground(c,top,bot,r){ for (let y = GY; y < H; y++) RC(c,0,y,W,1, mix(top,bot,(y-GY)/(H-GY))); RC(c,0,GY-1,W,2,mix(top,'#ffffff',.18));
  for (let i = 0; i < 220; i++) RC(c,r()*W,GY+r()*(H-GY),1+r()*2,1,mix(bot,'#000',.25)); for (let x = 0; x < W; x += 3) if (r() > .6) RC(c,x,GY-3,1,3,mix(top,'#fff',.1)); }
function crowd(c,r,y,n,col,cols){ for (let i = 0; i < n; i++){ const x = r()*W, h = 9 + r()*5; const cc = cols ? cols[Math.floor(r()*cols.length)] : col;
    RC(c,x,y-h,5,h,cc); DISC(c,x+2.5,y-h-2,2,mix(cc,'#c9a27a',.45)); if (r() > .7) RC(c,x-1,y-h-3,1,8,'#4a3a2a'); } }
function fence(c,y,col){ RC(c,0,y,W,2,col); for (let x = 0; x < W; x += 12){ RC(c,x,y-2,3,14,col); RC(c,x,y-3,3,1,mix(col,'#fff',.2)); } RC(c,0,y+9,W,2,col); }
function snowGround(c,r){ for (let i = 0; i < 90; i++) RC(c,r()*W,GY-2+r()*4,6+r()*14,2,'#f4f8ff'); }
function ship(c,x,y,s,hull,sail){ RC(c,x,y,40*s,4*s,hull); for (let i = 0; i < 4*s; i++) RC(c,x-i,y-i,40*s+2*i,1,hull);
  RC(c,x+19*s,y-30*s,2,30*s,'#4a3322'); for (let i = 0; i < 10; i++) RC(c,x+8*s,y-28*s+i*2.4*s,24*s,2.4*s, i%2 ? sail : '#e9e1cf'); for (let i = 0; i < 8; i++) RC(c,x+i*5*s,y+1,3,3,'#e0c06a'); }
function water(c,y0,y1,top,bot,r){ for (let y = y0; y < y1; y++) RC(c,0,y,W,1,mix(top,bot,(y-y0)/(y1-y0))); for (let i = 0; i < 80; i++) RC(c,r()*W,y0+r()*(y1-y0),4+r()*10,1,mix(top,'#ffffff',.25)); }
function banners(c,r,y,n){ for (let i = 0; i < n; i++){ const x = 30 + i*(W-60)/n + r()*10; RC(c,x,y-34,1,34,'#3a2a1a'); const col = ['#d6262c','#e8d48a','#2a5aa0'][i%3]; RC(c,x+1,y-34,12,8,col); RC(c,x+13,y-33,2,6,col); } }
function spears(c,r,y,n,col){ for (let i = 0; i < n; i++){ const x = r()*W; LN(c,x,y,x+3,y-34-r()*8,1,col); RC(c,x+3,y-38,2,3,'#cfd6dd'); } }
function haystack(c,x,y,col){ for (let i = 0; i < 12; i++){ const w = 24 - Math.abs(i-8)*2.2; RC(c,x-w/2,y-i*1.4,w,2,col);} }

// сцена с анимированными элементами
function buildScene(cent){
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const r = rng(cent*7919+13); const A = { torches:[], snow:false, mist:false, stars:false };
  const torch = x => { A.torches.push(x); };
  switch (cent){
  case 9: sky(c,'#2b2f4f','#e08f5a'); DISC(c,350,150,17,'#ffd9a0'); hills(c,'#3a3f5a',170,14,38,r); pines(c,'#1f2a35',178,r,34,18,34);
    water(c,150,GY-18,'#6a5a7a','#b5724a',r); ship(c,60,170,1,'#5a3a22','#c42a2a'); ship(c,350,176,.8,'#5a3a22','#2a4a8a');
    hut(c,16,GY-8,34,22,'#6b4a2a','#3a2a18'); hut(c,410,GY-8,38,24,'#6b4a2a','#3a2a18'); wall(c,GY-12,24,'#5a3c22','palisade'); ground(c,'#5a6a32','#2f3a1c',r);
    crowd(c,r,GY-3,22,'#1b1620',['#1b1620','#2a1c1c','#20202c']); torch(70); torch(420); break;
  case 10: sky(c,'#3b2f4a','#e8a05a'); DISC(c,110,140,16,'#ffe6b0'); hills(c,'#4a3f55',165,10,50,r); pines(c,'#25303a',172,r,30,20,36);
    tower(c,130,GY-10,26,60,'#6b4a2a','#7a2a22'); tower(c,330,GY-10,26,60,'#6b4a2a','#7a2a22'); wall(c,GY-14,28,'#5a3c22','palisade');
    RC(c,200,GY-70,90,6,'#6b4a2a'); church(c,210,GY-14,1.2,'#7d5a35','#e3b23c',20); hut(c,20,GY-10,34,24,'#6b4a2a','#3a2a18'); hut(c,420,GY-10,38,24,'#6b4a2a','#3a2a18');
    ground(c,'#5f6d34','#34401e',r); crowd(c,r,GY-3,26,'#1b1620',['#1b1620','#2a1c1c','#20202c']); torch(120); torch(360); break;
  case 11: sky(c,'#35466b','#f0b878'); DISC(c,400,120,15,'#fff2c8'); hills(c,'#4a5878',172,10,60,r); pines(c,'#2a3a48',176,r,22,16,28);
    wall(c,GY-16,30,'#d9d2c0','stone'); church(c,172,GY-16,2.2,'#efe9d8','#d6a82a',24); church(c,30,GY-16,1.0,'#e0d8c3','#2a7a6a',20); church(c,400,GY-16,1.0,'#e0d8c3','#2a7a6a',20);
    ground(c,'#6a7a3a','#38421e',r); crowd(c,r,GY-3,26,'#1b1620',['#1b1620','#3a2a2a','#202a3c']); torch(150); torch(340); break;
  case 12: sky(c,'#46517a','#f0c08a'); DISC(c,90,125,14,'#fff4d0'); hills(c,'#5a6788',170,10,55,r); pines(c,'#2f4252',176,r,20,16,26);
    wall(c,GY-16,30,'#e6e0cf','stone'); RC(c,190,GY-90,100,76,'#efe8d6'); RC(c,215,GY-62,50,48,'#2c2a3a'); for (let i = 0; i < 26; i++) RC(c,215+i*2,GY-62-Math.sqrt(26*26-(i-12)*(i-12)*1)*0.0,50,0,'#000');
    RC(c,225,GY-76,30,16,'#2c2a3a'); church(c,206,GY-78,.9,'#efe8d6','#e3b23c',8); church(c,40,GY-16,1.0,'#e6e0cf','#3a6aa8',20); church(c,400,GY-16,1.0,'#e6e0cf','#3a6aa8',20);
    ground(c,'#6a8040','#3a4a22',r); crowd(c,r,GY-3,26,'#1b1620',['#1b1620','#3a2a2a','#202a3c']); torch(170); torch(310); break;
  case 13: sky(c,'#56688c','#d9e4f2'); hills(c,'#8a9ab8',172,10,60,r); pines(c,'#3a5058',180,r,40,22,42); pines(c,'#f0f6ff',178,r,10,10,16);
    wall(c,GY-14,28,'#6b4a2a','palisade'); hut(c,30,GY-10,36,26,'#7a5a38','#3a2a18',true); hut(c,410,GY-10,36,26,'#7a5a38','#3a2a18',true); church(c,200,GY-14,1.2,'#e8ecf2','#2a6a8a',20);
    ground(c,'#e8f0fa','#aabbd2',r); snowGround(c,r); crowd(c,r,GY-3,22,'#1b1a22',['#1b1a22','#3a2a3a','#2a3340']); A.snow = true; torch(140); torch(350); break;
  case 14: sky(c,'#5a3a4a','#f08a5a'); DISC(c,240,150,22,'#ffc080'); hills(c,'#52405a',176,8,70,r); spears(c,r,GY-14,26,'#2a1f26'); banners(c,r,GY-12,6);
    haystack(c,60,GY-4,'#a58a3a'); haystack(c,430,GY-4,'#a58a3a'); ground(c,'#6f7a38','#3f4820',r); crowd(c,r,GY-3,30,'#161218',['#161218','#2a1a1a']); A.mist = true; torch(30); torch(450); break;
  case 15: sky(c,'#2e3a62','#e8a868'); DISC(c,70,130,14,'#fff0c0'); hills(c,'#454e72',172,8,60,r); wall(c,GY-20,34,'#ece6d6','stone');
    tower(c,40,GY-20,24,70,'#e8e0cc','#b23a2a'); tower(c,415,GY-20,24,70,'#e8e0cc','#b23a2a'); church(c,150,GY-20,1.4,'#f2ecdc','#e8b830',24); church(c,290,GY-20,1.1,'#f2ecdc','#e8b830',20);
    ground(c,'#6a7a3a','#34401c',r); crowd(c,r,GY-3,26,'#1a1620',['#1a1620','#40262a','#22283a']); torch(120); torch(360); break;
  case 16: sky(c,'#2a2f55','#f0987a'); DISC(c,400,125,14,'#ffe8c0'); hills(c,'#4a4668',176,6,70,r); wall(c,GY-18,32,'#9a3426','stone'); tower(c,20,GY-18,22,66,'#9a3426','#2a7a4a');
    const cols = ['#d6262c','#2a9a5a','#e8b830','#2a5aa8','#e8b830','#d6262c']; const xs = [150,184,212,250,284,318];
    RC(c,170,GY-74,100,56,'#b8472a'); for (let i = 0; i < 6; i++){ RC(c,xs[i]-8+(i%2?2:0),GY-52-(i===2||i===3?22:0),14,36+(i===2||i===3?22:0),'#c3573a'); const bt = GY-52-(i===2||i===3?22:0); RC(c,xs[i]-5+(i%2?2:0),bt-5,10,5,'#e8dcc0'); onion(c,xs[i]+(i%2?2:0),bt-16,1.25,cols[i],true); }
    ground(c,'#6a7a3a','#34401c',r); crowd(c,r,GY-3,28,'#1a1620',['#1a1620','#40262a','#22283a']); torch(130); torch(340); break;
  case 17: sky(c,'#35405e','#e8a070'); DISC(c,80,140,15,'#ffe0b0'); hills(c,'#4a5270',172,8,60,r); water(c,160,GY-16,'#5a6a88','#a8805a',r);
    for (let k = 0; k < 2; k++){ const x = 90 + k*190; LN(c,x,GY-20,x+80,GY-20,3,'#6b4a2a'); for (let i = 0; i < 9; i++) LN(c,x+i*9,GY-20,x+i*9+3,GY-62+Math.abs(i-4)*3,2,'#7a5a38'); LN(c,x-6,GY-30,x+92,GY-30,2,'#7a5a38'); RC(c,x+30,GY-96,2,60,'#4a3322'); RC(c,x+10,GY-92,40,2,'#4a3322'); }
    wall(c,GY-12,24,'#5a3c22','palisade'); hut(c,12,GY-8,40,26,'#7a5a38','#3a2a18'); hut(c,430,GY-8,40,26,'#7a5a38','#3a2a18'); ground(c,'#6a6a38','#38381c',r);
    crowd(c,r,GY-3,24,'#1a1620',['#1a1620','#2a2a1a','#20283a']); torch(60); torch(410); break;
  case 19: sky(c,'#3a3a66','#e6a070'); DISC(c,100,132,13,'#ffe6b8'); hills(c,'#4a4a6e',180,5,90,r);
    RC(c,0,GY-74,W,60,'#4e8a6a'); RC(c,0,GY-78,W,5,'#f2ecd8'); RC(c,0,GY-16,W,3,'#f2ecd8'); for (let x = 3; x < W; x += 12){ RC(c,x,GY-72,3,56,'#f2ecd8'); RC(c,x+5,GY-62,4,10,'#2a3050'); RC(c,x+5,GY-44,4,10,'#2a3050'); RC(c,x+5,GY-30,4,8,'#2a3050'); }
    RC(c,196,GY-92,88,18,'#f2ecd8'); for (let i = 0; i < 9; i++) RC(c,196+i*2,GY-92-i*.6,88-i*4,1,'#f2ecd8'); RC(c,236,GY-122,8,108,'#d9c9a0'); RC(c,233,GY-126,14,5,'#c9b98a'); RC(c,238,GY-134,4,8,'#e8c040'); RC(c,239,GY-142,2,8,'#e8c040'); RC(c,236,GY-18,8,4,'#b8a878');
    ground(c,'#8a8474','#4a463c',r); for (let i = 0; i < 90; i++) RC(c,r()*W,GY+r()*(H-GY),5,2,'#6a665a'); crowd(c,r,GY-3,22,'#14121c',['#14121c','#2a1c22','#1c2230']); torch(100); torch(380); break;
  case 20: sky(c,'#26203e','#c8584a'); A.snow = true; hills(c,'#3a2e4a',182,5,90,r); wall(c,GY-22,34,'#8a2e22','stone'); for (let x = 6; x < W; x += 18){ RC(c,x,GY-14,3,5,'#3a1a14'); }
    const star = (x,y,rr) => { const gl = c.globalAlpha; c.globalAlpha = .25; DISC(c,x,y,rr+4,'#ff4a2a'); c.globalAlpha = gl; for (let i = 0; i < 5; i++){ const a = -Math.PI/2 + i*Math.PI*2/5; LN(c,x,y,x+Math.cos(a)*rr,y+Math.sin(a)*rr,2,'#e8241c'); } DISC(c,x,y,2,'#e8241c'); };
    RC(c,205,GY-112,34,92,'#8a2e22'); for (let x = 205; x < 239; x += 6) RC(c,x,GY-116,4,4,'#8a2e22'); RC(c,214,GY-96,16,16,'#f2ecd8'); LN(c,222,GY-88,222,GY-94,1,'#222'); LN(c,222,GY-88,226,GY-88,1,'#222');
    RC(c,211,GY-132,22,16,'#8a2e22'); for (let i = 0; i < 26; i++){ const ww = 22 - i*.85; if (ww > 1) RC(c,222-ww/2,GY-132-i,ww,1,'#2a6a4a'); } RC(c,221,GY-170,2,14,'#c8a24a'); star(222,GY-176,7);
    tower(c,50,GY-22,20,56,'#8a2e22','#2a6a4a'); star(60,GY-92,4); tower(c,405,GY-22,20,56,'#8a2e22','#2a6a4a'); star(415,GY-92,4);
    RC(c,330,GY-20,80,20,'#4a4a52'); RC(c,340,GY-30,60,10,'#5a5a64'); RC(c,350,GY-38,40,8,'#6a6a74'); RC(c,356,GY-16,28,16,'#1a1a1e');
    ground(c,'#e8eef6','#aebbd0',r); snowGround(c,r); crowd(c,r,GY-3,24,'#14121c',['#14121c','#2a1c22','#3a1a1a']); torch(130); torch(300); break;
  case 18: sky(c,'#12163a','#7a5a7a'); A.stars = true; stars(c,r,70); DISC(c,380,70,11,'#f4f0d8'); hills(c,'#242a4a',178,5,90,r);
    water(c,160,GY-14,'#2a3a6a','#4a5a8a',r); RC(c,0,GY-60,W,46,'#e8dfa8'); for (let x = 6; x < W; x += 18){ RC(c,x,GY-52,8,14,'#2a2f4a'); RC(c,x+3,GY-52,2,14,'#e8c050'); } RC(c,0,GY-64,W,4,'#f2ecd0'); for (let x = 3; x < W; x += 18) RC(c,x,GY-26,3,12,'#f6f2e0');
    RC(c,230,GY-120,5,60,'#d6b24a'); for (let i = 0; i < 40; i++) RC(c,232.5-(40-i)*.05-(i<6?0:0),GY-160+i,1+(i/40)*3,1,'#e8c658'); RC(c,222,GY-100,22,40,'#e0d8b0'); RC(c,232,GY-168,1,10,'#e8c658');
    ground(c,'#4a5a42','#25301e',r); crowd(c,r,GY-3,24,'#0c0c18',['#0c0c18','#1a1a2a']); for (let x = 40; x < W; x += 90){ RC(c,x,GY-46,2,46,'#1a1a22'); RC(c,x-2,GY-52,6,6,'#ffd070'); A.torches.push(x+1); } break;
  }
  return { cv, A };
}
const sceneCache = {};
function getScene(cent){ return sceneCache[cent] || (sceneCache[cent] = buildScene(cent)); }
function drawScene(ctx,cent,t){
  const s = getScene(cent); ctx.drawImage(s.cv,0,0);
  // факелы
  for (const x of s.A.torches){ const y = GY - 34, fl = Math.sin(t*.3+x)*1.2;
    RC(ctx,x,y,2,34,'#3a2a1a'); RC(ctx,x-2,y-1,6,3,'#5a3a22'); const gl = ctx.globalAlpha; ctx.globalAlpha = .18; DISC(ctx,x+1,y-6,14+fl,'#ffa040'); ctx.globalAlpha = gl;
    RC(ctx,x-1,y-8,4,7,'#e8601c'); RC(ctx,x,y-11-fl,2,6,'#ffc040'); RC(ctx,x,y-6,2,3,'#fff0a0'); }
  if (s.A.snow){ ctx.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++){ const x = (i*53 + t*.5 + Math.sin(t*.02+i)*6) % W, y = (i*37 + t*(0.6+(i%3)*.3)) % GY; ctx.fillRect(x|0,y|0,1+(i%2),1+(i%2)); } }
  if (s.A.mist){ ctx.globalAlpha = .12; for (let i = 0; i < 5; i++) RC(ctx,((t*.2+i*120)%(W+160))-80,GY-40+i*8,160,12,'#ffe0c0'); ctx.globalAlpha = 1; }
}
function drawForeground(ctx,cent){ // низкий забор поверх земли, как в референсе
  const col = cent === 13 ? '#4a3a2a' : cent === 18 ? '#1a1a26' : '#3a2a1c'; RC(ctx,0,H-14,W,14,col); RC(ctx,0,H-14,W,1,mix(col,'#fff',.2)); for (let x = 0; x < W; x += 12) RC(ctx,x,H-14,1,14,mix(col,'#000',.4)); }

// ===== Бойцы =====
function ik(l1,l2,tx,ty,bend){ let d = Math.hypot(tx,ty); const mx = l1+l2-.01; if (d > mx){ tx *= mx/d; ty *= mx/d; d = mx; } if (d < .5) d = .5;
  const a = (l1*l1 - l2*l2 + d*d)/(2*d), h = Math.sqrt(Math.max(0,l1*l1-a*a)), ux = tx/d, uy = ty/d; return { ex: ux*a - uy*h*bend, ey: uy*a + ux*h*bend, tx, ty }; }
const IDLE = { hx:9, hy:3, bx:5, by:7, wa:.55, ta:.12, ff:8, fb:-7, py:0 };
const KF = {
  light: [[0,IDLE],[.25,{hx:-3,hy:-9,bx:2,by:-3,wa:-1.0,ta:-.1,ff:6,fb:-9}],[.5,{hx:17,hy:1,bx:8,by:4,wa:1.6,ta:.4,ff:13,fb:-8}],[.7,{hx:15,hy:2,bx:8,by:4,wa:1.7,ta:.38,ff:13,fb:-8}],[1,IDLE]],
  thrust:[[0,IDLE],[.3,{hx:-1,hy:2,bx:-4,by:4,wa:1.45,ta:-.05,ff:6,fb:-9}],[.5,{hx:21,hy:0,bx:12,by:2,wa:1.5,ta:.4,ff:14,fb:-8}],[.7,{hx:19,hy:0,bx:10,by:2,wa:1.5,ta:.4,ff:14,fb:-8}],[1,IDLE]],
  heavy: [[0,IDLE],[.4,{hx:-2,hy:-18,bx:2,by:-12,wa:-.3,ta:-.22,ff:5,fb:-10}],[.6,{hx:15,hy:9,bx:9,by:6,wa:2.3,ta:.6,ff:16,fb:-9,py:3}],[.78,{hx:15,hy:9,bx:9,by:6,wa:2.3,ta:.6,ff:16,fb:-9,py:3}],[1,IDLE]],
  air:   [[0,IDLE],[.2,{hx:0,hy:-10,bx:3,by:-4,wa:-.6,ta:-.05,ff:2,fb:-2}],[.5,{hx:16,hy:4,bx:8,by:4,wa:1.9,ta:.35,ff:7,fb:-1}],[1,{hx:12,hy:4,bx:6,by:4,wa:1.6,ta:.3,ff:6,fb:-2}]],
  cast:  [[0,IDLE],[.4,{hx:6,hy:-14,bx:4,by:-14,wa:.1,ta:-.15,ff:6,fb:-9}],[.7,{hx:18,hy:-6,bx:14,by:-6,wa:1.0,ta:.3,ff:12,fb:-8}],[1,IDLE]],
  dash:  [[0,{hx:16,hy:2,bx:9,by:3,wa:1.5,ta:.65,ff:14,fb:-12}],[1,{hx:16,hy:2,bx:9,by:3,wa:1.5,ta:.65,ff:14,fb:-12}]],
  block: [[0,{hx:8,hy:-6,bx:6,by:-2,wa:.05,ta:.05,ff:6,fb:-6,py:2}],[1,{hx:8,hy:-6,bx:6,by:-2,wa:.05,ta:.05,ff:6,fb:-6,py:2}]],
  hit:   [[0,{hx:2,hy:6,bx:0,by:8,wa:-.4,ta:-.35,ff:5,fb:-9}],[1,{hx:4,hy:5,bx:2,by:7,wa:-.2,ta:-.2,ff:6,fb:-8}]],
  win:   [[0,{hx:8,hy:-20,bx:4,by:-8,wa:.2,ta:-.05,ff:7,fb:-7}],[1,{hx:8,hy:-22,bx:4,by:-8,wa:.1,ta:-.05,ff:7,fb:-7}]]
};
function kf(p,fr){ p = Math.max(0,Math.min(1,p)); for (let i = 1; i < fr.length; i++){ if (p <= fr[i][0]){ const a = fr[i-1], b = fr[i], t = (p-a[0])/(b[0]-a[0]||1), o = {}; for (const k in IDLE){ const va = a[1][k] ?? 0, vb = b[1][k] ?? 0; o[k] = va + (vb-va)*t; } return o; } } const o = {}; for (const k in IDLE) o[k] = fr[fr.length-1][1][k] ?? 0; return o; }

const ATKDUR = { light:16, heavy:30, air:18 };
function getPose(f,time){
  let P = Object.assign({}, IDLE), legs = 'stand', ph = 0;
  const wp = f.R.weapon, thrust = wp === 'spear';
  const dur = f.st === 'sp1' || f.st === 'sp2' ? (f.spDur || 30) : (ATKDUR[f.st] || 30);
  if (f.st === 'light') P = kf(f.t/dur, thrust ? KF.thrust : KF.light);
  else if (f.st === 'heavy') P = kf(f.t/dur, thrust ? KF.thrust : KF.heavy);
  else if (f.st === 'air') P = kf(f.t/dur, KF.air);
  else if (f.st === 'sp1' || f.st === 'sp2'){ P = f.spType === 'dash' ? kf(0,KF.dash) : kf(f.t/dur, KF.cast); if (f.spType === 'dash' && f.t < 6) P = kf(f.t/6, [[0,KF.cast[1][1]],[1,KF.dash[0][1]]]); }
  else if (f.st === 'block') P = kf(0,KF.block);
  else if (f.st === 'hit') P = kf(f.t/Math.max(1,f.stun),KF.hit);
  else if (f.st === 'win') P = kf(.5+Math.sin(time*.1)*.5,KF.win);
  else if (f.st === 'ko'){ P = { hx:-6,hy:2,bx:-8,by:3,wa:-1.2,ta:-1.45,ff:14,fb:10,py:0 }; legs = 'ko'; }
  else { const mv = Math.abs(f.vx) > .3; if (mv){ ph = f.wt*.22; legs = 'walk'; P.ta = .15; } else P.py = Math.sin(time*.08+f.seed)*.8; if (!mv) { P.hy += Math.sin(time*.08+f.seed)*.6; } }
  if (f.air && f.st !== 'ko'){ legs = 'air'; }
  return { P, legs, ph };
}
function drawFighter(c,f,time,opts){
  opts = opts || {}; const R = f.R, col = f.tint ? Object.assign({}, R.col, { c1:R.col.c3, c3:R.col.c1, hair:R.col.c2 }) : R.col;
  const dir = f.dir; c.save(); c.translate(Math.round(f.x), Math.round(f.y)); if (dir < 0) c.scale(-1,1);
  const lieDown = f.st === 'ko'; const { P, legs, ph } = getPose(f,time);
  // тень
  c.globalAlpha = .35; RC(c,-12 - (lieDown?10:0),-1,24 + (lieDown?20:0),3,'#000'); c.globalAlpha = 1;
  const kd = lieDown ? Math.min(1,f.t/18) : 0;
  let py = -21 + P.py + (lieDown ? kd*15 : 0), ta = lieDown ? -1.45*kd + .12*(1-kd) : P.ta;
  const px = lieDown ? -kd*6 : 0;
  const pel = { x:px, y:py };
  // ноги
  let ffx = P.ff, fbx = P.fb, ffy = 0, fby = 0;
  if (legs === 'walk'){ ffx = 8*Math.sin(ph); fbx = -8*Math.sin(ph); ffy = -Math.max(0,Math.cos(ph))*4; fby = -Math.max(0,-Math.cos(ph))*4; }
  if (legs === 'air'){ ffx = 8; fbx = -3; ffy = -9; fby = -6; }
  if (legs === 'ko'){ ffx = 18*kd + 8*(1-kd); fbx = 22*kd - 7*(1-kd); ffy = -2*kd; fby = -1*kd; }
  const skirt = R.dress; const legC = skirt ? col.c1 : col.c2, boot = '#1a1410';
  const leg = (fx,fy,back) => { const t = ik(11,11,fx-pel.x, fy+(-pel.y) ,-1); const kx = pel.x+t.ex, ky = pel.y+t.ey, tx = pel.x+t.tx, ty = pel.y+t.ty;
    LN(c,pel.x,pel.y,kx,ky,3,back ? mix(legC,'#000',.3) : legC); LN(c,kx,ky,tx,ty,3,back ? mix(legC,'#000',.3) : legC); RC(c,tx-1,ty-1,5,3,boot); };
  leg(fbx,fby,true);
  // плащ
  const fl = Math.sin(time*.12+f.seed)*2; const nx = pel.x + Math.sin(ta)*15, ny = pel.y - Math.cos(ta)*15;
  if (R.cape !== false && R.id !== 'olga' && !lieDown) LN(c,nx-1,ny+2,nx-9-fl-(Math.abs(f.vx)>.3?4:0),ny+18,3,mix(col.c3,'#000',.35));
  // задняя рука
  const sh = { x:nx, y:ny+2 };
  const arm = (hx,hy,back) => { const t = ik(9,9,hx,hy,1); const ex = sh.x+t.ex, ey = sh.y+t.ey, hxx = sh.x+t.tx, hyy = sh.y+t.ty; const ac = back ? mix(col.c1,'#000',.3) : col.c1;
    LN(c,sh.x,sh.y,ex,ey,3,ac); LN(c,ex,ey,hxx,hyy,2,col.skin); RC(c,hxx-1,hyy-1,3,3,col.skin); return {x:hxx,y:hyy}; };
  arm(P.bx,P.by,true);
  leg(ffx,ffy,false);
  // туловище
  LN(c,pel.x,pel.y,nx,ny,7,col.c1); LN(c,pel.x,pel.y-1,nx,ny+1,2,mix(col.c1,'#fff',.15)); RC(c,pel.x-3,pel.y-2,7,2,col.c2);
  if (R.dress){ for (let i = 0; i < 17; i++){ const w = 5 + i*.55; RC(c,pel.x-w/2-1+ (lieDown?0:0),pel.y-3+i*(lieDown?.3:1),w+2,1,i%4===3?col.c2:col.c1); } }
  else if (!lieDown){ RC(c,pel.x-2,ny+1,5,2,col.c3); }
  if (col.c3 && !R.dress) { LN(c,nx-2,ny+1,pel.x+1,pel.y-4,1,col.c3); }
  // голова
  const hx = nx + Math.sin(ta)*5 + 1, hy = ny - Math.cos(ta)*5 - 4; RC(c,nx-1,ny-2,3,3,mix(col.skin,'#000',.15));
  drawHead(c,hx,hy,1.15,R,col,f.st);
  // передняя рука и оружие
  const h = arm(P.hx,P.hy,false);
  drawWeapon(c,h.x,h.y,P.wa,R.weapon,col);
  c.restore();
  // эффекты
  if (f.shield > 0){ const a = .35 + Math.sin(time*.3)*.1; c.globalAlpha = a; DISC(c,f.x,f.y-24,27,'#5ac8ff'); c.globalAlpha = a*1.8; for (let i = 0; i < 40; i++){ const an = i/40*Math.PI*2; RC(c,f.x+Math.cos(an)*27,f.y-24+Math.sin(an)*27,1,1,'#d8f4ff'); } c.globalAlpha = 1; }
  if (f.buff > 0){ c.globalAlpha = .3; for (let i = 0; i < 6; i++) RC(c,f.x-10+((i*7+time*.8)%20),f.y-50+((time*1.3+i*9)%48)*0+ (i*8)%40,2,6,'#ff4a2a'); c.globalAlpha = 1; }
  if (f.counter > 0){ c.globalAlpha = .45 + Math.sin(time*.5)*.2; DISC(c,f.x,f.y-24,23,'#ffd23f'); c.globalAlpha = 1; }
  if (f.flash > 0 && f.flash%4 < 2){ c.globalAlpha = .6; RC(c,f.x-10,f.y-50,20,50,'#ffffff'); c.globalAlpha = 1; }
}

// Подробная голова: s — масштаб (1.15 в бою, ~3.5 в портретах)
function drawHead(c,hx,hy,s,R,col,st){
  const Q = (x,y,w,h,cl) => { const px = Math.round(hx + x*s), py = Math.round(hy + y*s); c.fillStyle = cl; c.fillRect(px, py, Math.max(1,Math.round(w*s)), Math.max(1,Math.round(h*s))); };
  const sk = col.skin, shade = mix(sk,'#5a2a1a',.28), lite = mix(sk,'#ffffff',.25), hair = col.hair, dk = mix(hair,'#000000',.45), hl = mix(hair,'#ffffff',.25);
  const pain = st === 'hit' || st === 'ko', shout = st === 'light' || st === 'heavy' || st === 'air' || st === 'sp1' || st === 'sp2', win = st === 'win';
  const long = R.dress || R.id === 'olga';
  // волосы сзади
  if (!R.bald && R.hat !== 'helm' && R.hat !== 'shapka'){ Q(-7,-4.5,3.2,long ? 13 : 8,hair); Q(-7,-4.5,1,long ? 13 : 8,dk); }
  if (R.lock){ Q(-7,-3.5,1.6,6,col.hair); Q(-6,-6.2,3,2,col.hair); }
  DISC(c,Math.round(hx),Math.round(hy),Math.max(3,Math.round(5.6*s)),sk);
  Q(-3.5,3.6,7.5,1.6,shade);                                 // тень под челюстью
  Q(-5.4,-1,2,5,shade);                                      // затылочная тень
  if (R.bald && !R.lock){ Q(-5.6,-3,1.8,4.4,hair); }
  Q(-1,-4.6,4.5,1,lite); Q(3.6,.6,2,1.4,lite);              // блик на лбу и скуле
  Q(-5.6,-.6,2.2,3.2,shade); Q(-5,-.1,1,1.6,mix(sk,'#b04a3a',.3)); // ухо
  // волосы / причёска
  if (!R.bald && R.hat !== 'helm' && R.hat !== 'shapka'){ Q(-6,-6.2,11.4,3.4,hair); Q(-6,-6.2,11.4,1,hl); Q(1,-3.4,5,1.5,hair); Q(-5.2,-3.4,2.2,4,hair); Q(-5.2,-3.4,.8,4,dk); if (long) Q(-6.2,-3,1.6,10,dk); }
  // брови, глаз, нос, рот
  const brow = R.bald ? mix(hair,'#000',.2) : dk;
  Q(1,-2.9,4,1.2,brow); if (pain) Q(1,-2.2,3.4,.8,brow);
  Q(1.4,-1.5,3,2,'#f4f0e8'); Q(1.4,-1.6,3,.6,shade);
  if (st === 'ko'){ Q(1.6,-.8,2.6,.6,'#1a1010'); } else { Q(win ? 2.6 : 3,-1.2,1.5,1.6,'#2a4a8a'); Q(win ? 3 : 3.5,-1.1,.8,1.1,'#0a0a0a'); }
  if (long) { Q(1.2,-1.9,3.2,.6,'#1a1010'); Q(4.3,-1.2,.7,.9,'#1a1010'); }
  if (R.glasses){ const g = '#1a1a1a'; Q(.5,-2.6,5,.6,g); Q(.5,.8,5,.6,g); Q(.5,-2.6,.6,3.8,g); Q(4.9,-2.6,.6,3.8,g); Q(-5,-2.5,5.6,.5,g); }
  Q(5,.2,1.5,2.2,shade); Q(5.4,2,1.1,.8,mix(shade,'#000',.2)); Q(5.2,.2,.7,1.2,lite);
  Q(-.5,.9,2,1.2,mix(sk,'#d86a5a',.25));                      // румянец
  if (pain){ Q(2.4,3,3,1.8,'#4a1010'); Q(2.6,3,2.6,.7,'#f4f0e8'); }
  else if (shout){ Q(2.4,2.8,3.2,2,'#5a1414'); Q(2.6,2.8,2.8,.8,'#f4f0e8'); Q(3,4,2,.7,'#c04a4a'); }
  else if (win){ Q(2.2,3,3.4,1,'#7a2a2a'); Q(2,2.6,.8,.8,'#7a2a2a'); Q(5.2,2.6,.8,.8,'#7a2a2a'); }
  else Q(2.6,3.2,2.8,.8,long ? '#c0405a' : '#8a3030');
  // борода / усы
  if (R.beard){ for (let i = 0; i < 7; i++) Q(-3.4+i*.35,2+i*.85,9.2-i*.9-(i>4?1:0),1.1,hair); Q(-3.4,2,1.2,4,dk); Q(0,3.5,1,3,hl); Q(2,2.2,4.4,1,hair); Q(2.6,3.1,2.4,.5,mix(hair,'#000',.2)); }
  if (R.goatee){ Q(2.4,4.2,2.8,2.4,hair); Q(3,6.4,1.6,1.4,hair); Q(2.2,2.2,4,.9,hair); }
  if (R.id === 'gorbachev') Q(-1.5,-5.4,2.6,1.8,'#9a4a3a');
  if (R.mustache){ Q(1.8,2,5.2,1.1,hair); Q(5.8,2.6,1.3,1.4,hair); Q(1.8,2,5.2,.4,hl); }
  // головные уборы
  const gold = '#e8c040', gd = '#a8841a', steel = '#aab2bd', sd = '#6e7580';
  switch (R.hat){
  case 'helm': Q(-6.2,-8,12.4,4.8,steel); Q(-6.2,-8,12.4,1.2,'#dfe6ee'); Q(-6.4,-3.8,12.8,1.4,sd); Q(4.4,-3.6,1.4,6,sd); Q(-.7,-11.2,1.4,3.4,steel); Q(-.7,-11.8,1.4,1,gold); Q(-4,-6.8,1.2,2.4,sd); Q(-3.8,-3.2,1.2,1.2,gold); Q(1,-3.2,1.2,1.2,gold); break;
  case 'crown': Q(-5.4,-7.4,10.8,3.2,gold); Q(-5.4,-4.6,10.8,.8,gd); for (let i = 0; i < 4; i++) Q(-5.4+i*3.4,-10,2.2,2.8,gold); Q(-.9,-6.9,1.8,1.8,'#d6262c'); Q(-4.3,-6.7,1.2,1.2,'#2a7ad6'); Q(2.3,-6.7,1.2,1.2,'#2aa64a'); break;
  case 'shapka': Q(-5.8,-9.5,11.6,5.4,'#8a1f2a'); Q(-6.2,-4.6,12.4,2.8,'#6a4a2a'); Q(-6.2,-4.6,12.4,.8,'#8a6a42'); Q(-6.2,-6.2,12.4,1,gold); Q(-.5,-12.6,1,3.2,gold); Q(-1.7,-11.4,3.4,1,gold); Q(-3,-8.4,1.2,1.2,gold); Q(2,-8.4,1.2,1.2,gold); break;
  case 'kokoshnik': Q(-4.8,-9,10,4.8,col.c3); Q(-4.8,-9,10,1,mix(col.c3,'#fff',.4)); Q(-3.4,-11,2,2,col.c3); Q(1,-11,2,2,col.c3); Q(-1.2,-11.6,2,2.6,col.c3); for (let i = 0; i < 4; i++) Q(-4+i*2.5,-5.5,1.2,1.2,'#f4f0e8'); Q(-7.4,-5,3.2,12,mix(col.c3,'#000',.25)); break;
  case 'cap': Q(-6.4,-8.8,12.8,4.6,mix(col.c1,'#000',.15)); Q(-6.6,-4.6,13.2,1.4,'#1a1a1a'); Q(3,-3.6,5.4,1.5,'#1a1a1a'); Q(-.8,-6.9,1.8,1.8,gold); Q(-6.4,-8.8,12.8,1,mix(col.c1,'#fff',.2)); break;
  case 'flat': Q(-6.2,-7.8,12.4,3.6,col.c1); Q(-6.2,-7.8,12.4,.9,mix(col.c1,'#fff',.2)); Q(1.6,-4.6,6.6,1.3,mix(col.c1,'#000',.35)); Q(-.6,-8.6,1.4,.9,col.c1); break;
  case 'tricorn': Q(-8.5,-6.8,17,3,'#1e1e1e'); Q(-5.2,-10,10.4,3.8,'#1e1e1e'); Q(-8.5,-6.8,17,.9,gold); Q(-8.5,-8.6,2.6,2,'#1e1e1e'); Q(5.8,-8.6,2.6,2,'#1e1e1e'); Q(1,-9.4,1.6,1.6,'#d6262c'); break;
  }
}
// Портрет-бюст (лицо крупным планом)
function bustCanvas(R,w,h){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const col = R.col;
  for (let y = 0; y < h; y++) RC(c,0,y,w,1,mix('#3a2a3a','#8a5a3a',y/h));
  const s = h*.052, hx = w*.48, hy = h*.47;
  // плечи
  RC(c,w*.08,h*.74,w*.84,h*.3,col.c1); RC(c,w*.08,h*.74,w*.84,Math.max(1,h*.04),col.c3); RC(c,w*.3,h*.72,w*.4,h*.08,mix(col.c1,'#000',.35));
  for (let i = 0; i < 3; i++) RC(c,w*(.2+i*.28),h*.82,Math.max(1,w*.04),h*.18,mix(col.c1,'#fff',.15));
  if (!R.dress) RC(c,w*.05,h*.74,w*.12,h*.3,mix(col.c3,'#000',.3));
  RC(c,hx-s*2.2,hy+s*4.5,s*4.6,s*4,mix(col.skin,'#000',.2)); // шея
  drawHead(c,hx,hy,s,R,col,'idle');
  return cv;
}
function drawWeapon(c,x,y,a,type,col){
  const dx = Math.sin(a), dy = -Math.cos(a); const P = (l) => [x+dx*l, y+dy*l];
  if (type === 'sword'){ LN(c,x-dx*3,y-dy*3,x+dx*2,y+dy*2,2,'#5a3a22'); const g = P(2); LN(c,g[0]-dy*3,g[1]+dx*3,g[0]+dy*3,g[1]-dx*3,1,'#e8c040'); const e = P(19); LN(c,g[0],g[1],e[0],e[1],2,'#dfe6ee'); LN(c,g[0],g[1],e[0],e[1],1,'#ffffff'); }
  else if (type === 'saber'){ LN(c,x-dx*3,y-dy*3,x+dx*2,y+dy*2,2,'#7a2a1a'); const g = P(2), m = P(11), e = P(19); LN(c,g[0],g[1],m[0],m[1],2,'#dfe6ee'); LN(c,m[0],m[1],e[0]+dy*-2,e[1]+dx*2,2,'#ffffff'); }
  else if (type === 'dagger'){ const g = P(1), e = P(10); LN(c,x-dx*2,y-dy*2,g[0],g[1],2,'#4a2a1a'); LN(c,g[0],g[1],e[0],e[1],2,'#dfe6ee'); }
  else if (type === 'spear'){ const b = P(-10), e = P(26), t = P(31); LN(c,b[0],b[1],e[0],e[1],2,'#6a4a2a'); LN(c,e[0],e[1],t[0],t[1],3,'#dfe6ee'); const t2 = P(34); LN(c,t[0],t[1],t2[0],t2[1],1,'#ffffff'); const k = P(24); RC(c,k[0]-1,k[1]-1,3,3,'#c0282c'); }
  else if (type === 'axe'){ const e = P(16); LN(c,x-dx*3,y-dy*3,e[0],e[1],2,'#6a4a2a'); const h1 = P(14), h2 = P(19); LN(c,h1[0]-dy*4,h1[1]+dx*4,h2[0]-dy*5,h2[1]+dx*5,3,'#cfd6dd'); }
  else if (type === 'mace'){ const e = P(15); LN(c,x-dx*3,y-dy*3,e[0],e[1],2,'#6a4a2a'); const b = P(19); DISC(c,b[0],b[1],4,'#8a8f98'); RC(c,b[0]-1,b[1]-1,2,2,'#cfd6dd'); for (let i = 0; i < 4; i++){ const an = i*Math.PI/2; RC(c,b[0]+Math.cos(an)*5-.5,b[1]+Math.sin(an)*5-.5,2,2,'#cfd6dd'); } }
  else if (type === 'staff'){ const b = P(-9), e = P(24); LN(c,b[0],b[1],e[0],e[1],2,'#7a5a32'); const t = P(27); DISC(c,t[0],t[1],3,'#e8c040'); RC(c,t[0]-1,t[1]-1,2,2,'#fff2a0'); }
}
// портрет/карточка
const portraitCache = {};
function portrait(R,w,h,upper){
  const key = R.id + w + h + (upper?1:0); if (portraitCache[key]) return portraitCache[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  if (upper){ return portraitCache[key] = bustCanvas(R,w,h); } const f = makeFighter(R,w/2,h-2,1); f.st = 'idle'; drawFighter(c,f,0); portraitCache[key] = cv; return cv;
}
function makeFighter(R,x,y,dir,mods){
  const m = mods || {}; return { R, x, y, dir, vx:0, vy:0, hp:0, maxhp:0, st:'idle', t:0, wt:0, air:false, cd:[0,0], lcd:0, hcd:0, buff:0, shield:0, counter:0, flash:0, stun:0, combo:0, seed:Math.random()*10, tint:!!m.tint, buf:null, hitDone:false, spType:null, spDur:30 };
}
