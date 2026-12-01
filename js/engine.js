// ===== Сохранения, звук, ввод, бой =====
const Save = {
  d: null,
  def(){ return { v:1, nick:'Воин', plums:150, owned:['rurik'], progress:0, cleared:[], cos:{frames:['f0'],banners:['b0'],titles:['t0']},
    eq:{avatar:'rurik',frame:'f0',banner:'b0',title:'t0'}, wins:0, losses:0, ow:0, ol:0, chosen:'rurik', sound:true }; },
  load(){ let d = null; try { d = JSON.parse(localStorage.getItem('mr_save_v1')); } catch(e){}
    this.d = Object.assign(this.def(), d || {}); this.d.cos = Object.assign(this.def().cos, this.d.cos||{}); this.d.eq = Object.assign(this.def().eq, this.d.eq||{}); },
  write(){ try { localStorage.setItem('mr_save_v1', JSON.stringify(this.d)); } catch(e){} if (window.Net && Net.user) Net.queueSync(); },
  set(fn){ fn(this.d); this.write(); }
};

// --- звук (WebAudio, всё синтезируется) ---
const Snd = { ctx:null,
  init(){ if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} },
  tone(f,d,type,vol,slide){ if (!this.ctx || !Save.d.sound) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f,t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d); g.gain.setValueAtTime(vol||.08,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t+d); },
  noise(d,vol,hp){ if (!this.ctx || !Save.d.sound) return; const n = this.ctx.sampleRate*d, b = this.ctx.createBuffer(1,n,this.ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random()*2-1)*(1-i/n); const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), fl = this.ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = hp || 800; g.gain.value = vol || .12; s.buffer = b; s.connect(fl); fl.connect(g); g.connect(this.ctx.destination); s.start(); },
  play(n){ switch (n){ case 'swing': this.noise(.12,.06,2500); break; case 'hit': this.noise(.14,.18,500); this.tone(140,.12,'square',.1,-80); break; case 'heavy': this.noise(.25,.25,300); this.tone(90,.25,'sawtooth',.14,-50); break;
    case 'block': this.tone(900,.08,'square',.07,-300); this.noise(.06,.1,3000); break; case 'special': this.tone(300,.3,'sawtooth',.09,500); break; case 'heal': this.tone(500,.35,'sine',.1,500); break;
    case 'ko': this.tone(200,.7,'sawtooth',.14,-170); this.noise(.5,.2,200); break; case 'ui': this.tone(660,.05,'square',.05); break; case 'buy': this.tone(520,.08,'square',.07); setTimeout(()=>this.tone(780,.12,'square',.07),80); break;
    case 'win': [523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,.2,'square',.08),i*130)); break; case 'fight': this.tone(180,.35,'sawtooth',.12,60); break; case 'chest': this.tone(120,.5,'triangle',.12,200); break; } }
};

// --- ввод ---
const Input = { held:{l:0,r:0,d:0}, press:{u:0,a1:0,a2:0,s1:0,s2:0}, touch:false,
  map:{ KeyA:'l', ArrowLeft:'l', KeyD:'r', ArrowRight:'r', KeyS:'d', ArrowDown:'d', ShiftLeft:'d', KeyW:'u', ArrowUp:'u', Space:'u', KeyJ:'a1', KeyZ:'a1', KeyK:'a2', KeyX:'a2', KeyL:'s1', KeyC:'s1', KeyU:'s2', KeyV:'s2', Semicolon:'s2' },
  down(k){ if (k in this.held) this.held[k] = 1; else this.press[k] = 1; }, up(k){ if (k in this.held) this.held[k] = 0; },
  take(){ const I = { l:this.held.l, r:this.held.r, d:this.held.d, u:this.press.u, a1:this.press.a1, a2:this.press.a2, s1:this.press.s1, s2:this.press.s2 }; for (const k in this.press) this.press[k] = 0; return I; },
  clear(){ for (const k in this.held) this.held[k] = 0; for (const k in this.press) this.press[k] = 0; }
};
addEventListener('keydown', e => { if (e.repeat) { if (Input.map[e.code]) e.preventDefault(); return; } const k = Input.map[e.code]; if (k && App.view === 'fight'){ Input.down(k); e.preventDefault(); } });
addEventListener('keyup', e => { const k = Input.map[e.code]; if (k) Input.up(k); });
addEventListener('blur', () => Input.clear());

// --- параметры боя ---
const GRAV = .36, JUMPV = -6.4, XMIN = 22, XMAX = W - 22;
const ATK = { light:{a0:4,a1:9,dmg:6,rng:30,kb:1.6,stun:12}, heavy:{a0:12,a1:18,dmg:14,rng:36,kb:4.6,stun:22}, air:{a0:3,a1:14,dmg:8,rng:28,kb:2,stun:14} };
const WREACH = { sword:0, spear:14, axe:0, mace:-2, staff:7, saber:2, dagger:-8 };
const SPDUR = { proj:28, dash:0, heal:36, shield:26, slam:36, buff:32, counter:22 };

function newFight(opts){ // {p:Ruler, e:Ruler, cent, diff, onEnd, net, side, pHpMul, eHpMul, ePow}
  const F = { cent:opts.cent, onEnd:opts.onEnd, diff:opts.diff || .5, net:opts.net || null, phase:'intro', phaseT:0, round:1, wins:{p:0,e:0}, timer:3600, projs:[], parts:[], shake:0, hitstop:0, slow:0, over:false, hits:0, t:0, ann:'', flawless:true };
  const sameTint = opts.p.id === opts.e.id;
  F.p = makeFighter(opts.p,150,GY,1); F.e = makeFighter(opts.e,330,GY,-1,{tint:sameTint});
  F.p.pow = 1; F.e.pow = opts.ePow || 1; F.p.maxhp = F.p.hp = Math.round(100*opts.p.hp*(opts.pHpMul||1)); F.e.maxhp = F.e.hp = Math.round(100*opts.e.hp*(opts.eHpMul||1));
  F.e.ai = { think:20, mode:'idle', mt:0 };
  if (F.net && F.net.side === 'guest'){ F.p.x = 330; F.p.dir = -1; F.e.x = 150; F.e.dir = 1; }
  F.e.remote = !!F.net; F.p.local = true;
  return F;
}
function resetRound(F){ for (const f of [F.p,F.e]){ f.hp = f.maxhp; f.st = 'idle'; f.t = 0; f.vx = f.vy = 0; f.y = GY; f.air = false; f.cd = [0,0]; f.lcd = f.hcd = 0; f.buff = f.shield = f.counter = f.flash = 0; f.buf = null; f.combo = 0; }
  const a = F.net && F.net.side === 'guest' ? [330,150] : [150,330]; F.p.x = a[0]; F.e.x = a[1]; F.p.dir = a[0] < a[1] ? 1 : -1; F.e.dir = -F.p.dir; F.projs = []; F.timer = 3600; F.winnerText = ''; F.phase = 'intro'; F.phaseT = 0; F.slow = 0; if (F.e.ai){ F.e.ai.think = 30; F.e.ai.mode = 'idle'; } }

function addParts(F,x,y,n,col,spd){ for (let i = 0; i < n; i++){ const a = Math.random()*Math.PI*2, s = (.5+Math.random())*(spd||2); F.parts.push({ x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s-1, life:16+Math.random()*14, col }); } }

function startAtk(F,f,name){
  f.st = name; f.t = 0; f.hitDone = false;
  if (name === 'sp1' || name === 'sp2'){ const i = name === 'sp1' ? 0 : 1, sp = f.R.sp[i]; f.spType = sp.type; f.spIdx = i; f.cd[i] = sp.cd; f.spDur = sp.type === 'dash' ? sp.dur + 8 : SPDUR[sp.type]; if (!f.remote) Snd.play(sp.type === 'heal' ? 'heal' : 'special'); }
  else if (!f.remote) Snd.play('swing');
}
function atkDur(f){ return f.st === 'sp1' || f.st === 'sp2' ? f.spDur : ATKDUR[f.st]; }
function isBusy(f){ return f.st === 'light' || f.st === 'heavy' || f.st === 'air' || f.st === 'sp1' || f.st === 'sp2'; }

function hitboxOf(f){
  const R = f.R, bonus = f.buff > 0 ? 1.25 : 1, pm = R.pow * (f.pow || 1) * bonus, d = f.dir, reach = WREACH[R.weapon] || 0, y0 = f.y - 54, y1 = f.y - 2;
  const box = (len) => d > 0 ? { x0:f.x-4, x1:f.x+len } : { x0:f.x-len, x1:f.x+4 };
  if (f.st === 'light' || f.st === 'heavy' || f.st === 'air'){ const a = ATK[f.st]; if (f.t < a.a0 || f.t > a.a1) return null; let dmg = a.dmg, kb = a.kb, stun = a.stun;
    if (f.st === 'light' && f.combo >= 2){ dmg += 5; kb = 4.2; stun = 20; }
    return Object.assign(box(a.rng+reach), { y0, y1, dmg:dmg*pm, kb, stun, heavy:f.st === 'heavy' || f.combo >= 2 }); }
  if (f.st === 'sp1' || f.st === 'sp2'){ const sp = f.R.sp[f.spIdx];
    if (f.spType === 'dash' && f.t >= 6 && f.t <= f.spDur-4) return Object.assign(box(26), { y0, y1, dmg:sp.dmg*pm, kb:4.5, stun:22, heavy:true });
    if (f.spType === 'slam' && f.t >= 14 && f.t <= 19) return { x0:f.x-sp.rad, x1:f.x+sp.rad, y0:f.y-30, y1:f.y+4, dmg:sp.dmg*pm, kb:4.5, stun:24, heavy:true, ground:true }; }
  return null;
}
function bodyOf(f){ return { x0:f.x-9, x1:f.x+9, y0:f.y-52, y1:f.y }; }
function overlap(a,b){ return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; }

function setKO(F,loser){
  if (F.phase !== 'fight') return; loser.hp = 0; loser.st = 'ko'; loser.t = 0; loser.vy = -3.6; loser.vx = -loser.dir*2.4; loser.air = true; loser.buf = null; Snd.play('ko');
  F.phase = 'ko'; F.phaseT = 0; F.loser = loser; F.slow = 1; if (loser === F.p) F.flawless = false;
}
function hurt(F,d,att,dmg,kb,stun,heavy){
  if (d.st === 'ko' || F.phase !== 'fight') return false;
  const px = (att.x + d.x)/2, py = d.y - 30;
  if (d.counter > 0){ d.counter = 0; d.flash = 14; Snd.play('special'); addParts(F,px,py,14,'#ffd23f',3);
    const cd = d.R.sp[d.spIdx != null ? d.spIdx : 0]; const cdmg = ((cd && cd.type === 'counter') ? cd.dmg : 20) * d.R.pow;
    if (F.net){ if (d.local) Net.send('hit',{ dmg:cdmg, kb:5, stun:24, heavy:true, dir:d.dir, x:d.x }); } else hurt(F,att,d,cdmg,5,24,true); return true; }
  const front = (att.x - d.x)*d.dir > 0; let blocked = d.st === 'block' && !d.air && front;
  if (d.shield > 0){ dmg *= .3; kb *= .3; stun = 0; } else if (blocked){ dmg *= .12; kb *= .4; stun = 0; }
  d.hp -= dmg; d.vx += (d.x >= att.x ? 1 : -1)*kb; if (!blocked && d.shield <= 0 && stun > 0){ d.st = 'hit'; d.t = 0; d.stun = stun; d.buf = null; d.combo = 0; }
  F.hitstop = heavy ? 7 : 4; F.shake = heavy ? 6 : 2.5; F.hits++; addParts(F,px,py,blocked ? 5 : 10,blocked ? '#cfe9ff' : '#ffb14a',blocked ? 2 : 3);
  Snd.play(blocked || d.shield > 0 ? 'block' : heavy ? 'heavy' : 'hit');
  if (d.hp <= 0){ d.hp = 0; setKO(F,d); if (F.net && d.local) Net.send('ko',{}); } return true;
}

function spawnProj(F,f,local){ const sp = f.R.sp[f.spIdx]; const pm = f.R.pow*(f.pow||1)*(f.buff > 0 ? 1.25 : 1);
  F.projs.push({ x:f.x+f.dir*20, y:f.y-30, vx:f.dir*sp.spd, dmg:sp.dmg*pm, own:f, col:sp.col || '#fff', life:220, local:local !== false, big:sp.dmg > 13, ice:/Ледов/.test(sp.name) }); }

function fstep(F,f,I,o){
  f.wt++; if (f.lcd > 0) f.lcd--; if (f.hcd > 0) f.hcd--; if (f.cd[0] > 0) f.cd[0]--; if (f.cd[1] > 0) f.cd[1]--; if (f.buff > 0) f.buff--; if (f.shield > 0) f.shield--; if (f.counter > 0) f.counter--; if (f.flash > 0) f.flash--;
  const act = F.phase === 'fight'; const sp = 1.5*f.R.spd*(f.buff > 0 ? 1.25 : 1);
  if (f.st === 'ko'){ f.t++; f.vx *= f.air ? .99 : .85; }
  else if (f.st === 'hit'){ f.t++; f.vx *= .88; if (f.t >= f.stun){ f.st = 'idle'; f.t = 0; } }
  else {
    for (const k of ['a1','a2','s1','s2','u']) if (I[k]) f.buf = { k, ttl:10 };
    if (f.buf && --f.buf.ttl < 0) f.buf = null;
    if (!isBusy(f)){
      if (!f.air){ if ((o.x - f.x)*f.dir < 0 && Math.abs(o.x-f.x) > 4) f.dir = -f.dir; }
      if (I.d && !f.air){ f.st = 'block'; f.vx *= .5; }
      else { f.st = 'idle'; if (I.l) f.vx = -sp; else if (I.r) f.vx = sp; else if (!f.air) f.vx *= .6; }
      if (f.buf && act){ const k = f.buf.k, tryS = i => { const s = f.R.sp[i]; if (f.cd[i] <= 0 && !f.air){ startAtk(F,f,i ? 'sp2' : 'sp1'); f.buf = null; return true; } return false; };
        if (k === 'u' && !f.air){ f.vy = JUMPV; f.air = true; f.buf = null; }
        else if (k === 'a1'){ if (!(f.lcd > 0)){ f.combo = 0; startAtk(F,f,f.air ? 'air' : 'light'); f.buf = null; } }
        else if (k === 'a2' && !f.air){ if (!(f.hcd > 0)){ f.combo = 0; startAtk(F,f,'heavy'); f.buf = null; } }
        else if (k === 's1') tryS(0); else if (k === 's2') tryS(1); }
    } else {
      f.t++; const dur = atkDur(f), R = f.R;
      if (f.st === 'light'){ f.vx = f.t === 3 ? f.dir*1.6 : f.vx*.8; }
      if (f.st === 'heavy'){ f.vx = f.t === 10 ? f.dir*3 : f.vx*.85; }
      if (f.st === 'air'){ /* сохраняем инерцию */ }
      if (f.st === 'sp1' || f.st === 'sp2'){ const spd = R.sp[f.spIdx];
        if (f.spType === 'dash'){ if (f.t >= 6 && f.t <= f.spDur-4) f.vx = f.dir*5.8; else f.vx *= .8; }
        else f.vx *= .8;
        if (f.spType === 'proj' && f.t === 10){ spawnProj(F,f); if (F.net && f.local) Net.send('proj',{ x:f.x, dir:f.dir, idx:f.spIdx }); }
        if (f.spType === 'heal' && f.t === 12){ f.hp = Math.min(f.maxhp,f.hp+spd.amt); addParts(F,f.x,f.y-30,16,'#7aff9a',2); }
        if (f.spType === 'shield' && f.t === 8) f.shield = spd.dur;
        if (f.spType === 'buff' && f.t === 10){ f.buff = spd.dur; addParts(F,f.x,f.y-30,16,'#ff6a3a',2.5); }
        if (f.spType === 'counter' && f.t === 6) f.counter = spd.dur;
        if (f.spType === 'slam' && f.t === 14){ F.shake = 7; addParts(F,f.x-20,f.y-2,10,'#b89a6a',2.5); addParts(F,f.x+20,f.y-2,10,'#b89a6a',2.5); Snd.play('heavy'); } }
      const cmb = f.st === 'light' && f.combo < 2 && f.hitDone && f.t >= ATK.light.a1 && f.buf && f.buf.k === 'a1';
      if (cmb){ f.combo++; f.buf = null; startAtk(F,f,'light'); }
      else if (f.t >= dur){ if (f.st === 'light') f.lcd = f.combo >= 2 ? 50 : 26; else if (f.st === 'air') f.lcd = 26; else if (f.st === 'heavy'){ f.hcd = 55; f.lcd = Math.max(f.lcd || 0, 14); } f.st = 'idle'; f.t = 0; f.combo = 0; }
    }
  }
  // физика
  if (f.air || f.vy !== 0){ f.vy += GRAV; f.y += f.vy; if (f.y >= GY){ f.y = GY; f.vy = 0; if (f.air){ f.air = false; if (f.st === 'air'){ f.st = 'idle'; f.t = 0; } if (f.st !== 'ko') f.vx *= .5; } } }
  f.x += f.vx; if (f.x < XMIN){ f.x = XMIN; f.vx = 0; } if (f.x > XMAX){ f.x = XMAX; f.vx = 0; }
  // не наезжаем друг на друга
  if (f.st !== 'ko' && o.st !== 'ko' && Math.abs(o.x-f.x) < 14 && Math.abs(o.y-f.y) < 30){ const push = (14-Math.abs(o.x-f.x))/2; const s = f.x <= o.x ? -1 : 1; f.x += s*push*.6; }
}

function aiInput(F,e,p){
  const I = { l:0,r:0,d:0,u:0,a1:0,a2:0,s1:0,s2:0 }; if (F.phase !== 'fight') return I; const A = e.ai, df = F.diff, dist = Math.abs(p.x-e.x), toward = p.x > e.x ? 'r' : 'l', away = toward === 'r' ? 'l' : 'r';
  const reach = 34 + (WREACH[e.R.weapon]||0), busyP = isBusy(p);
  if (A.mt > 0) A.mt--;
  if (--A.think <= 0){ A.think = Math.round(6 + Math.random()*16*(1.5-df));
    if (busyP && dist < reach+26 && Math.random() < .25 + df*.5 && p.st !== 'sp2'){ A.mode = 'block'; A.mt = 14 + Math.random()*10; }
    else if (dist > reach+8) A.mode = Math.random() < .12 ? 'idle' : 'approach';
    else { const r = Math.random(); if (r < .5 + df*.2) A.mode = 'attack'; else if (r < .75) A.mode = 'retreat'; else A.mode = 'idle'; A.mt = 10; }
    if (Math.random() < .05 + df*.04 && !e.air) I.u = 1; }
  const S = e.R.sp;
  const can = i => e.cd[i] <= 0 && !isBusy(e) && !e.air && e.st !== 'hit' && Math.random() < .06 + df*.08;
  for (let i = 0; i < 2; i++) if (can(i)){ const t = S[i].type;
    if ((t === 'proj' && dist > 90) || (t === 'dash' && dist > 50 && dist < 130) || (t === 'slam' && dist < 52) || (t === 'heal' && e.hp < e.maxhp*.5) || (t === 'shield' && busyP && dist < 80) || (t === 'buff' && F.phaseT > 60) || (t === 'counter' && dist < 80 && dist > 30)) I[i ? 's2' : 's1'] = 1; }
  if (A.mode === 'approach') I[toward] = 1; else if (A.mode === 'retreat'){ I[away] = 1; } else if (A.mode === 'block') I.d = 1;
  else if (A.mode === 'attack' && dist < reach+6){ if (Math.random() < .3 + df*.25){ I[Math.random() < .35 ? 'a2' : 'a1'] = 1; A.think = 6; } if (e.st === 'light' && Math.random() < .35) I.a1 = 1; }
  else if (A.mode === 'attack') I[toward] = 1;
  if (!e.air && p.air && dist < 60 && Math.random() < .03 + df*.04) I.a1 = 1;
  return I;
}

function fightStep(F){
  F.t++; if (F.hitstop > 0){ F.hitstop--; return; }
  if (F.shake > 0) F.shake *= .85; if (F.shake < .2) F.shake = 0;
  for (const q of F.parts){ q.x += q.vx; q.y += q.vy; q.vy += .15; q.life--; } F.parts = F.parts.filter(q => q.life > 0);
  F.phaseT++;
  if (F.phase === 'intro'){ if (F.phaseT === 1) F.ann = 'РАУНД ' + F.round; if (F.phaseT === 70){ F.ann = 'БОЙ!'; Snd.play('fight'); } if (F.phaseT === 110){ F.ann = ''; F.phase = 'fight'; F.phaseT = 0; } }
  if (F.phase === 'ko' && F.phaseT === 1) F.ann = F.winnerText || 'K.O.';
  if (F.phase === 'ko'){ if (F.phaseT % 2) return; }
  // ввод
  const IN = F.phase === 'fight' ? Input.take() : { l:0,r:0,d:0,u:0,a1:0,a2:0,s1:0,s2:0 }; if (F.phase !== 'fight') Input.take();
  const idleI = { l:0,r:0,d:0,u:0,a1:0,a2:0,s1:0,s2:0 };
  fstep(F,F.p,F.phase === 'fight' ? IN : idleI,F.e);
  if (F.net){ remoteStep(F,F.e); if (F.t % 3 === 0) netState(F); } else fstep(F,F.e,F.phase === 'fight' ? aiInput(F,F.e,F.p) : idleI,F.p);
  if (F.phase === 'fight'){
    for (const a of (F.net ? [F.p] : [F.p,F.e])){ const d = a === F.p ? F.e : F.p, hb = hitboxOf(a); if (hb && !a.hitDone && overlap(hb,bodyOf(d))){ a.hitDone = true;
      if (F.net){ Net.send('hit',{ dmg:hb.dmg, kb:hb.kb, stun:hb.stun, heavy:hb.heavy, dir:a.dir, x:a.x }); F.hitstop = hb.heavy ? 6 : 3; addParts(F,(a.x+d.x)/2,d.y-30,8,'#ffb14a',3); Snd.play(hb.heavy ? 'heavy' : 'hit'); }
      else hurt(F,d,a,hb.dmg,hb.kb,hb.stun,hb.heavy); } }
    // снаряды
    for (const pr of F.projs){ pr.x += pr.vx; pr.life--; const tgt = pr.own === F.p ? F.e : F.p; if (pr.local && pr.life > 0 && overlap({x0:pr.x-5,x1:pr.x+5,y0:pr.y-5,y1:pr.y+5},bodyOf(tgt))){ pr.life = 0; addParts(F,pr.x,pr.y,8,pr.col,2.5);
        if (F.net) { Net.send('hit',{ dmg:pr.dmg, kb:3, stun:16, heavy:false, dir:pr.vx > 0 ? 1 : -1, x:pr.x - pr.vx*2 }); Snd.play('hit'); } else hurt(F,tgt,pr.own,pr.dmg,3,16,false); }
      if (pr.x < -10 || pr.x > W+10) pr.life = 0; }
    F.projs = F.projs.filter(p => p.life > 0);
    F.timer--; if (F.timer <= 0 && F.phase === 'fight'){ if (!F.net) timeUp(F, F.p.hp/F.p.maxhp > F.e.hp/F.e.maxhp ? F.e : F.p); else if (F.net.side === 'host'){ const lo = F.p.hp/F.p.maxhp > F.e.hp/F.e.maxhp ? F.e : F.p; Net.send('time',{ loser: lo === F.p ? 'host' : 'guest' }); timeUp(F,lo); } }
  }
  if (F.phase === 'ko' && F.phaseT > 150){
    const winP = F.loser === F.e; F.wins[winP ? 'p' : 'e']++;
    if (F.wins.p >= 2 || F.wins.e >= 2){ F.phase = 'end'; F.phaseT = 0; F.ann = F.wins.p >= 2 ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'; F.slow = 0; F.p.st = F.wins.p >= 2 ? 'win' : F.p.st; F.e.st = F.wins.e >= 2 ? 'win' : F.e.st; Snd.play(F.wins.p >= 2 ? 'win' : 'ko'); }
    else { F.round++; resetRound(F); }
  }
  if (F.phase === 'end' && F.phaseT > 170 && !F.over){ F.over = true; F.onEnd({ won:F.wins.p >= 2, wins:F.wins, flawless:F.flawless && F.wins.e === 0 }); }
}
function timeUp(F,loser){ F.winnerText = 'ВРЕМЯ!'; loser.hp = Math.min(loser.hp, 0); setKO(F,loser); }

// --- отрисовка боя ---
function renderFight(ctx,F,time){
  ctx.save(); if (F.shake) ctx.translate(Math.round((Math.random()-.5)*F.shake*2),Math.round((Math.random()-.5)*F.shake*2));
  drawScene(ctx,F.cent,time);
  const order = [F.p,F.e].sort((a,b) => a.y - b.y); for (const f of order) drawFighter(ctx,f,time);
  for (const pr of F.projs){ const c = pr.col; if (pr.ice){ for (let i = 0; i < 5; i++) RC(ctx,pr.x-pr.vx*i*1.3,pr.y+4-i*1.2,6,10+i*2,mix('#bfe8ff','#ffffff',i/5)); }
    else { DISC(ctx,pr.x,pr.y,pr.big ? 6 : 5,c); DISC(ctx,pr.x,pr.y,2,'#ffffff'); for (let i = 1; i < 6; i++){ ctx.globalAlpha = .5-i*.08; RC(ctx,pr.x-pr.vx*i*1.5,pr.y-1,3,3,c); } ctx.globalAlpha = 1; } }
  for (const q of F.parts){ ctx.globalAlpha = Math.min(1,q.life/10); RC(ctx,q.x,q.y,2,2,q.col); } ctx.globalAlpha = 1;
  drawForeground(ctx,F.cent); ctx.restore();
  if (F.phase === 'ko' || F.phase === 'end'){ ctx.globalAlpha = .18; RC(ctx,0,0,W,H,'#000'); ctx.globalAlpha = 1; }
}
