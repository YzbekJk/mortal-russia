// ===== Аккаунты (почта) и онлайн-бои через Supabase =====
const Net = {
  sb:null, user:null, enabled:false, lobby:null, room:null, onmsg:null, _t:null, status:'', lastRx:0,
  init(){
    const c = window.MR_CONFIG || {}; if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return;
    try { this.sb = supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY); this.enabled = true; } catch(e){ console.warn(e); return; }
    this.sb.auth.getSession().then(({ data }) => { if (data.session){ this.user = data.session.user; this.pull(); } });
    this.sb.auth.onAuthStateChange((ev, s) => { const was = this.user; this.user = s ? s.user : null; if (s && !was) this.pull(); if (window.App && App.refresh) App.refresh(); });
  },
  async signUp(email, pass, nick){ const r = await this.sb.auth.signUp({ email, password:pass, options:{ data:{ nick } } }); return r; },
  async signIn(email, pass){ return this.sb.auth.signInWithPassword({ email, password:pass }); },
  async signOut(){ await this.sb.auth.signOut(); this.user = null; },
  async reset(email){ return this.sb.auth.resetPasswordForEmail(email); },
  row(){ const d = Save.d; return { id:this.user.id, nick:d.nick, plums:d.plums, owned:d.owned, progress:d.progress, cleared:d.cleared, cos:d.cos, eq:d.eq, wins:d.wins, losses:d.losses, ow:d.ow, ol:d.ol, updated_at:new Date().toISOString() }; },
  async pull(){
    try { const { data, error } = await this.sb.from('profiles').select('*').eq('id', this.user.id).maybeSingle(); if (error) throw error;
      if (data){ Object.assign(Save.d, { nick:data.nick, plums:data.plums, owned:data.owned, progress:data.progress, cleared:data.cleared || [], cos:data.cos, eq:data.eq, wins:data.wins, losses:data.losses, ow:data.ow, ol:data.ol });
        if (!Save.d.owned.includes(Save.d.chosen)) Save.d.chosen = Save.d.owned[0]; try { localStorage.setItem('mr_save_v1', JSON.stringify(Save.d)); } catch(e){} }
      else await this.push();
      if (window.App) { App.toast('Профиль загружен'); App.refresh(); } } catch(e){ console.warn(e); if (window.App) App.toast('Не удалось загрузить профиль: ' + (e.message || e)); } },
  queueSync(){ clearTimeout(this._t); this._t = setTimeout(() => this.push(), 1500); },
  async push(){ if (!this.user) return; try { const { error } = await this.sb.from('profiles').upsert(this.row()); if (error) throw error; } catch(e){ console.warn('sync', e); } },
  async leaderboard(){ const { data, error } = await this.sb.from('profiles').select('nick,ow,ol').order('ow', { ascending:false }).limit(10); if (error) throw error; return data; },

  // --- поиск соперника ---
  findMatch(char, onStatus, onReady){
    this.cancel(); const me = this.user.id, nick = Save.d.nick, since = Date.now(); let matched = false;
    const lobby = this.sb.channel('mr-lobby', { config:{ presence:{ key:me }, broadcast:{ self:false } } }); this.lobby = lobby;
    const tryPair = () => { if (matched) return; const st = lobby.presenceState(), list = [];
      for (const k in st){ const m = st[k][0]; if (m && m.waiting) list.push(Object.assign({ id:k }, m)); }
      list.sort((a, b) => a.since - b.since || (a.id < b.id ? -1 : 1)); onStatus('В очереди: ' + list.length + ' игрок(ов)…');
      const i = list.findIndex(x => x.id === me);
      if (i >= 0 && i % 2 === 0 && list[i+1]){ matched = true; const g = list[i+1], room = me.slice(0,8) + Date.now().toString(36);
        lobby.send({ type:'broadcast', event:'match', payload:{ host:me, guest:g.id, room } }); this.enterRoom(room, 'host', char, onStatus, onReady); } };
    lobby.on('presence', { event:'sync' }, tryPair)
      .on('broadcast', { event:'match' }, ({ payload }) => { if (matched || payload.guest !== me) return; matched = true; this.enterRoom(payload.room, 'guest', char, onStatus, onReady); })
      .subscribe(async status => { if (status === 'SUBSCRIBED'){ await lobby.track({ waiting:true, nick, char, since }); onStatus('Ищем соперника…'); } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('Ошибка соединения. Проверь настройки Supabase Realtime.'); });
  },
  enterRoom(room, side, char, onStatus, onReady){
    if (this.lobby){ this.sb.removeChannel(this.lobby); this.lobby = null; }
    onStatus('Соперник найден! Подключение…'); const ch = this.sb.channel('mr-room-' + room, { config:{ broadcast:{ self:false } } }); this.room = ch; let opp = null, started = false, hello = null;
    const sendHello = () => ch.send({ type:'broadcast', event:'hello', payload:{ nick:Save.d.nick, char } });
    ch.on('broadcast', { event:'*' }, ({ event, payload }) => { this.lastRx = Date.now();
      if (event === 'hello'){ if (!opp){ opp = payload; } if (side === 'host' && !started){ started = true; const cent = 9 + Math.floor(Math.random()*12); ch.send({ type:'broadcast', event:'start', payload:{ cent } }); clearInterval(hello); onReady({ side, opp, cent }); } }
      else if (event === 'start'){ if (!started){ started = true; clearInterval(hello); onReady({ side, opp, cent:payload.cent }); } }
      else if (this.onmsg) this.onmsg(event, payload); })
      .subscribe(s => { if (s === 'SUBSCRIBED'){ sendHello(); hello = setInterval(() => { if (started){ clearInterval(hello); return; } sendHello(); }, 500); } });
    setTimeout(() => { if (!started){ clearInterval(hello); onStatus('Соперник не ответил. Попробуй ещё раз.'); this.cancel(); } }, 20000);
  },
  send(ev, payload){ if (this.room) this.room.send({ type:'broadcast', event:ev, payload }); },
  cancel(){ if (this.lobby){ this.sb.removeChannel(this.lobby); this.lobby = null; } if (this.room){ this.sb.removeChannel(this.room); this.room = null; } this.onmsg = null; }
};

// --- синхронизация боя ---
function netState(F){ const f = F.p; Net.send('st', { x:Math.round(f.x*10)/10, y:Math.round(f.y*10)/10, d:f.dir, s:f.st, t:f.t, a:f.air ? 1 : 0, hp:f.hp, mx:f.maxhp, sh:f.shield, bf:f.buff, ct:f.counter, vx:Math.round(f.vx*10)/10, sp:f.spType, si:f.spIdx, sd:f.spDur, sn:f.stun, cb:f.combo, fl:f.flash }); }
function remoteStep(F, f){
  const N = F.net, s = N.last; if (F.phase === 'ko' || F.phase === 'end'){ fstep(F,f,{l:0,r:0,d:0,u:0,a1:0,a2:0,s1:0,s2:0},F.p); return; } f.wt++; if (!s) return;
  if (F.phase === 'fight' || F.phase === 'intro'){ f.x += (s.x - f.x)*.5; f.y += (s.y - f.y)*.5; }
  f.dir = s.d; f.st = s.s; f.air = !!s.a; f.vx = s.vx; f.shield = s.sh; f.buff = s.bf; f.counter = s.ct; f.spType = s.sp; f.spIdx = s.si; f.spDur = s.sd || 30; f.stun = s.sn; f.combo = s.cb; f.flash = s.fl;
  if (s.t === N.lastT) f.t++; else { f.t = s.t; N.lastT = s.t; } f.maxhp = s.mx; if (F.phase === 'fight') f.hp = s.hp;
  if (f.st === 'ko' && F.phase === 'fight' && f.hp <= 0) setKO(F, f);
  if (f.hp <= 0 && f.st !== 'ko' && F.phase === 'fight') f.hp = 0;
}
function netAttach(F){
  const N = F.net; N.last = null; N.lastT = -1;
  Net.onmsg = (ev, p) => {
    if (ev === 'st'){ N.last = p; }
    else if (ev === 'hit'){ hurt(F, F.p, { x:p.x, dir:p.dir }, p.dmg, p.kb, p.stun, p.heavy); }
    else if (ev === 'ko'){ if (F.phase === 'fight') setKO(F, F.e); }
    else if (ev === 'proj'){ F.e.spIdx = p.idx; F.e.dir = p.dir; spawnProj(F, F.e, false); F.projs[F.projs.length-1].x = p.x + p.dir*20; }
    else if (ev === 'time'){ if (F.phase === 'fight') timeUp(F, p.loser === N.side ? F.p : F.e); }
    else if (ev === 'leave'){ N.left = true; }
  };
}
