// ===== Интерфейс, режимы игры, главный цикл =====
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const urlCache = {};
function pimg(R, w, h, upper){ const k = R.id + w + h + (upper ? 1 : 0); if (!urlCache[k]) urlCache[k] = portrait(R, w, h, upper).toDataURL(); return urlCache[k]; }
const cur = () => RULERS[Math.min(Save.d.progress, RULERS.length-1)].cent;

const App = {
  view:'menu', F:null, D:null, ctx:null, menuT:0, mf:null, toastT:null,
  toast(t){ const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => e.classList.remove('on'), 2600); },
  refresh(){ if (this.view !== 'menu') return; const s = this.screen || 'menu'; if (ui[s]) ui[s](this.arg); }
};

let lay = '';
function fit(){ const vw = innerWidth, vh = innerHeight, st = $('#stage'), portrait = vh > vw*1.05; const fightish = App.view === 'fight' || App.view === 'dialog'; const key = (portrait ? 'p' : 'l') + (portrait && fightish ? 'f' : '') + vw + 'x' + vh; if (key === lay) return; lay = key;
  st.classList.toggle('pt', portrait); st.classList.toggle('pf', portrait && fightish);
  if (portrait){ st.style.width = vw + 'px'; st.style.height = vh + 'px'; st.style.setProperty('--u', (vw/250) + 'px'); }
  else { let w = vw, h = w*9/16; if (h > vh){ h = vh; w = h*16/9; } st.style.width = w + 'px'; st.style.height = h + 'px'; st.style.setProperty('--u', (w/480) + 'px'); } }
addEventListener('resize', () => { lay = ''; fit(); }); addEventListener('orientationchange', () => setTimeout(() => { lay = ''; fit(); }, 200)); fit();

// ----- экраны -----
const ui = {};
function go(name, arg, clear){ App.view = name === 'menu' ? 'menu' : 'menu'; App.screen = name; App.arg = arg; ui[name](arg); }
function setUI(html, clear){ $('#ui').innerHTML = '<div class="scr' + (clear ? ' clear' : '') + '">' + html + '</div>'; }
function topbar(back){
  const d = Save.d, acc = Net.enabled ? (Net.user ? esc((Net.user.email || '').split('@')[0]) : 'Войти') : 'Аккаунт';
  return '<div class="top">' + (back ? '<button class="sm alt" data-act="menu">Меню</button>' : '') + '<div class="sp"></div>' +
    '<div class="chip"><span class="plum"></span> <b>' + d.plums + '</b></div>' +
    '<div class="chip" data-act="profile" style="cursor:pointer"><img class="pimg" style="width:1.6em;height:1.6em;object-fit:cover;object-position:top" src="' + pimg(RMAP[d.eq.avatar] || RULERS[0], 24, 24, true) + '"> ' + esc(d.nick) + '</div>' +
    '<button class="sm alt" data-act="auth">' + acc + '</button><button class="sm alt" data-act="snd">' + (d.sound ? 'Звук: вкл' : 'Звук: выкл') + '</button></div>';
}
ui.menu = () => { App.view = 'menu'; App.screen = 'menu'; showHud(false);
  setUI(topbar(false) + '<div class="logo">MORTAL<br>RUSSIA</div><div class="sub">БИТВА ПРАВИТЕЛЕЙ</div><div class="menu">' +
    '<button data-act="story">Сюжет</button><button data-act="online">Онлайн</button><button data-act="shop">Сундуки и магазин</button><button data-act="profile">Профиль</button>' +
    '<button data-act="collection">Правители</button><button data-act="help">Управление</button></div>' +
    '<div style="text-align:center;margin-top:.5em"><a class="btn gold sm" href="' + esc((window.MR_CONFIG||{}).APK_URL || '#') + '" download>Скачать APK (Android)</a></div>', true); };

ui.story = () => { const d = Save.d;
  let h = topbar(true) + '<h2>Сюжет: победи всех правителей</h2><div class="mut">Побеждай боссов — получай сливы. Сундуки открывают правителей до века твоего текущего этапа.</div><div class="grid stages grow" style="margin-top:.5em">';
  RULERS.forEach((r, i) => { const lock = i > d.progress, done = d.cleared.includes(r.id); h += '<div class="card ' + (lock ? 'lock' : '') + (done ? ' done' : '') + '" ' + (lock ? '' : 'data-act="stage" data-arg="' + i + '"') + '><img src="' + pimg(r, 64, 64, true) + '"><b>' + (lock ? '???' : esc(r.name)) + '</b><small>' + CENTS[r.cent].era + '</small></div>'; });
  h += '</div>'; setUI(h); };
ui.stage = (i) => { i = +i; const d = Save.d, boss = RULERS[i]; if (!d.owned.includes(d.chosen)) d.chosen = d.owned[0];
  let h = topbar(true) + '<h2>Этап ' + (i+1) + ': ' + esc(boss.name) + '</h2><div class="row grow split" style="align-items:stretch;min-height:0;gap:1em"><div class="panel side" style="text-align:center"><img class="pimg" style="height:10em" src="' + pimg(boss, 56, 64) + '"><div class="big">' + esc(boss.name) + '</div><div class="mut">' + CENTS[boss.cent].era + ' · ' + CENTS[boss.cent].name + '</div>' + spList(boss) + '</div><div class="panel grow"><div class="mut" style="margin-bottom:.3em">Выбери бойца:</div><div class="grid pick">' + pickCards(d.chosen) + '</div></div></div>' +
    '<div style="text-align:center;margin-top:.5em"><button class="gold" data-act="fight" data-arg="' + i + '">В БОЙ!</button></div>'; setUI(h); App.screen = 'stage'; App.arg = i; };
function spList(r){ return '<div style="text-align:left;font-size:.7em;margin-top:.4em">' + r.sp.map(s => '<div><b style="color:var(--gold)">' + esc(s.name) + '</b><br><span class="mut">' + esc(s.note) + '</span></div>').join('') + '</div>'; }
function pickCards(sel){ return Save.d.owned.map(id => { const r = RMAP[id]; return '<div class="card ' + (id === sel ? 'sel' : '') + '" data-act="pick" data-arg="' + id + '"><img src="' + pimg(r, 64, 64, true) + '"><b>' + esc(r.name) + '</b><small>' + CENTS[r.cent].era + '</small></div>'; }).join(''); }

ui.collection = () => { let h = topbar(true) + '<h2>Правители</h2><div class="grid grow coll">';
  RULERS.forEach(r => { const own = Save.d.owned.includes(r.id), ra = RARITY(r.cent); h += '<div class="panel" style="' + (own ? '' : 'filter:grayscale(1) brightness(.5)') + ';display:flex;gap:.4em"><img class="pimg" style="width:5em;align-self:flex-start" src="' + pimg(r, 64, 64, true) + '"><div><b>' + (own ? esc(r.name) : '???') + '</b> <span class="tag" style="color:' + ra.c + '">' + ra.n + '</span><div class="mut">' + CENTS[r.cent].era + ' · ' + r.years + '</div>' + (own ? spList(r) : '<div class="mut">Найди в сундуке</div>') + '</div></div>'; });
  setUI(h + '</div>'); };

ui.shop = (tab) => { tab = tab || 'frames'; const d = Save.d, cc = cur(); App.era = App.era || cc; if (App.era > cc) App.era = cc;
  const eras = []; for (let c = 9; c <= cc; c++) eras.push(c);
  const pool = RULERS.filter(r => r.cent <= App.era), left = pool.filter(r => !d.owned.includes(r.id)).length;
  let h = topbar(true) + '<div class="shop-cols grow"><div class="panel" style="text-align:center"><h2>Сундук эпохи</h2><canvas class="chest" id="chestc" width="36" height="28"></canvas>' +
    '<div class="mut">Выпадают правители с IX по выбранный век. Новых в пуле: ' + left + '/' + pool.length + '. Повтор вернёт ' + DUP_REFUND + ' слив.</div>' +
    '<div style="margin:.4em 0">Век: <select data-chg="era">' + eras.map(c => '<option value="' + c + '"' + (c === App.era ? ' selected' : '') + '>' + CENTS[c].era + '</option>').join('') + '</select></div>' +
    '<button class="gold" data-act="chest" ' + (d.plums < CHEST_PRICE ? 'disabled' : '') + '>Открыть за ' + CHEST_PRICE + ' <span class="plum"></span></button>' + (d.plums < CHEST_PRICE ? '<div class="mut" style="margin-top:.3em">Не хватает слив — побеждай боссов в сюжете или в онлайне.</div>' : '') + '</div>' +
    '<div class="panel"><h2>Оформление профиля</h2><div class="tabs">' + [['frames','Рамки'],['banners','Фоны'],['titles','Титулы']].map(t => '<button class="sm ' + (tab === t[0] ? 'on' : '') + '" data-act="shoptab" data-arg="' + t[0] + '">' + t[1] + '</button>').join('') + '</div><div>' + cosList(tab) + '</div></div></div>';
  setUI(h); App.screen = 'shop'; App.arg = tab; drawChest(); };
function cosList(tab){ const d = Save.d, key = tab === 'frames' ? 'frame' : tab === 'banners' ? 'banner' : 'title'; return COSMETICS[tab].map(it => { const own = d.cos[tab].includes(it.id), eq = d.eq[key] === it.id;
  const sw = tab === 'frames' ? '<span class="sw" style="background:' + it.color + '"></span>' : tab === 'banners' ? '<span class="sw" style="background:linear-gradient(90deg,' + it.a + ',' + it.b + ');width:2em"></span>' : '';
  return '<div class="row" style="padding:.25em 0;border-bottom:.1em solid #3a2a22"><div class="grow">' + sw + esc(it.name) + '</div>' + (eq ? '<span class="tag" style="color:#7aff9a">надето</span>' : own ? '<button class="sm alt" data-act="equip" data-arg="' + tab + '|' + it.id + '">Надеть</button>' : '<button class="sm" data-act="buyc" data-arg="' + tab + '|' + it.id + '" ' + (d.plums < it.price ? 'disabled' : '') + '>' + it.price + ' <span class="plum"></span></button>') + '</div>'; }).join(''); }
function drawChest(){ const cv = $('#chestc'); if (!cv) return; const c = cv.getContext('2d'); chestArt(c, false); }
function chestArt(c, open){ c.clearRect(0,0,36,28); RC(c,4,12,28,14,'#7a4a22'); for (let i = 0; i < 4; i++) RC(c,4,13+i*3,28,1,'#5a3418'); RC(c,3,12,30,2,'#e8b84a'); RC(c,3,24,30,2,'#e8b84a'); RC(c,3,12,2,14,'#e8b84a'); RC(c,31,12,2,14,'#e8b84a');
  if (!open){ RC(c,4,4,28,9,'#8a5a2a'); RC(c,4,4,28,2,'#a8743a'); RC(c,3,4,30,2,'#e8b84a'); RC(c,3,11,30,2,'#e8b84a'); RC(c,3,4,2,9,'#e8b84a'); RC(c,31,4,2,9,'#e8b84a'); }
  else { RC(c,4,0,28,3,'#8a5a2a'); RC(c,3,0,30,1,'#e8b84a'); c.globalAlpha = .6; RC(c,8,3,20,9,'#fff2a0'); c.globalAlpha = 1; }
  RC(c,16,12,4,5,'#ffd23f'); RC(c,17,14,2,2,'#5a3a0a'); }
var acts_chest = () => { const d = Save.d; if (d.plums < CHEST_PRICE) return; Snd.play('chest'); d.plums -= CHEST_PRICE;
  const pool = RULERS.filter(r => r.cent <= App.era), tw = pool.reduce((a, r) => a + RARITY(r.cent).w, 0); let x = Math.random()*tw, pick = pool[0]; for (const r of pool){ x -= RARITY(r.cent).w; if (x <= 0){ pick = r; break; } }
  const dup = d.owned.includes(pick.id); if (dup) d.plums += DUP_REFUND; else d.owned.push(pick.id); Save.write();
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<canvas class="chest shake" id="mc" width="36" height="28" style="width:12em;height:9.3em"></canvas><div class="mut">Открываем…</div>'; $('#ui').appendChild(m); chestArt(m.querySelector('canvas').getContext('2d'), false);
  setTimeout(() => { const ra = RARITY(pick.cent); chestArt(m.querySelector('canvas').getContext('2d'), true); m.querySelector('canvas').classList.remove('shake'); Snd.play(dup ? 'ui' : 'win');
    m.innerHTML = '<div class="rv"><div class="tag" style="color:' + ra.c + ';font-size:.9em">' + ra.n + '</div><img class="pimg" style="height:13em;border:.2em solid #e8b84a" src="' + pimg(pick, 64, 64, true) + '"><h2>' + esc(pick.name) + '</h2><div class="mut">' + CENTS[pick.cent].era + ' · ' + pick.years + '</div>' + spList(pick) + (dup ? '<div style="color:#ffd23f;margin:.4em 0">Уже есть — возвращено ' + DUP_REFUND + ' слив</div>' : '<div style="color:#7aff9a;margin:.4em 0">Новый правитель в коллекции!</div>') + '<button class="gold" data-act="closemodal">Отлично</button></div>'; }, 1500); };

ui.profile = () => { const d = Save.d, f = COSMETICS.frames.find(x => x.id === d.eq.frame), b = COSMETICS.banners.find(x => x.id === d.eq.banner), t = COSMETICS.titles.find(x => x.id === d.eq.title);
  let h = topbar(true) + '<h2>Профиль</h2><div class="row grow split" style="align-items:stretch;gap:1em;min-height:0"><div class="panel side"><div class="pcard" style="background:linear-gradient(120deg,' + b.a + ',' + b.b + ')"><div class="avatar" style="border-color:' + f.color + ';box-shadow:0 0 .6em ' + f.color + '"><img src="' + pimg(RMAP[d.eq.avatar], 48, 48, true) + '"></div><div><div class="big" style="text-shadow:.1em .1em 0 #000">' + esc(d.nick) + '</div><div class="tag" style="color:#ffd23f">' + esc(t.name) + '</div></div></div>' +
    '<div style="margin-top:.6em">Победы в сюжете: <b>' + d.wins + '</b> · Поражения: <b>' + d.losses + '</b><br>Онлайн: <b>' + d.ow + '</b> побед / <b>' + d.ol + '</b> поражений<br>Правителей: <b>' + d.owned.length + '/' + RULERS.length + '</b> · Этап: <b>' + Math.min(d.progress + 1, RULERS.length) + '/' + RULERS.length + '</b></div>' +
    '<div style="margin-top:.6em">Ник: <input id="nick" maxlength="16" value="' + esc(d.nick) + '"></div><button class="sm" data-act="savenick">Сохранить ник</button></div>' +
    '<div class="panel grow"><div class="mut">Аватар (твои правители):</div><div class="grid pick">' + d.owned.map(id => '<div class="card ' + (id === d.eq.avatar ? 'sel' : '') + '" data-act="avatar" data-arg="' + id + '"><img src="' + pimg(RMAP[id], 48, 48, true) + '"><b>' + esc(RMAP[id].name) + '</b></div>').join('') + '</div><div class="mut" style="margin-top:.5em">Рамки, фоны и титулы — в магазине.</div></div></div>'; setUI(h); };

ui.help = () => setUI(topbar(true) + '<h2>Управление</h2><div class="row split" style="gap:1em;align-items:stretch"><div class="panel grow"><b style="color:var(--gold)">Клавиатура</b><br>A / D или ← → — движение<br>W или ↑ или Пробел — прыжок<br>S или ↓ — блок<br>J или Z — быстрый удар (3 раза подряд — комбо)<br>K или X — сильный удар<br>L или C — способность 1<br>U или V — способность 2</div><div class="panel grow"><b style="color:var(--gold)">Телефон</b><br>Большие кнопки на экране: стрелки, ПРЫЖОК, БЛОК, УДАР, СИЛА и две способности. Можно играть и вертикально, и горизонтально. Удар в прыжке — воздушная атака.<br><br><b style="color:var(--gold)">Правила</b><br>Бой до двух побед в раундах. За каждую победу над боссом — сливы. На сливы покупай сундуки (новые правители) и оформление профиля.</div></div>');

ui.auth = () => { if (!Net.enabled){ setUI(topbar(true) + '<h2>Аккаунт</h2><div class="panel">Серверы Supabase не подключены. Укажи SUPABASE_URL и SUPABASE_ANON_KEY в <b>js/config.js</b> (инструкция — в README). Пока игра сохраняется на этом устройстве, сюжет работает без сети.</div>'); return; }
  if (Net.user){ setUI(topbar(true) + '<h2>Аккаунт</h2><div class="panel">Вход выполнен: <b>' + esc(Net.user.email) + '</b><br><span class="mut">Прогресс, сливы и коллекция синхронизируются с сервером.</span><br><br><button data-act="syncnow" class="sm">Синхронизировать</button> <button class="alt sm" data-act="logout">Выйти</button></div>'); return; }
  setUI(topbar(true) + '<h2>Вход по почте</h2><div class="panel" style="max-width:24em;margin:0 auto;width:100%"><input id="em" type="email" placeholder="Почта" autocomplete="email"><input id="pw" type="password" placeholder="Пароль (от 6 символов)" autocomplete="current-password"><input id="nk" placeholder="Ник (для регистрации)" maxlength="16"><div class="row wrap"><button data-act="login">Войти</button><button class="alt" data-act="signup">Регистрация</button><button class="alt sm" data-act="resetpw">Забыл пароль</button></div><div id="amsg" class="mut" style="margin-top:.4em"></div></div>'); };

ui.online = () => { const d = Save.d; if (!d.owned.includes(d.chosen)) d.chosen = d.owned[0];
  let h = topbar(true) + '<h2>Онлайн-бой</h2>';
  if (!Net.enabled) h += '<div class="panel">Онлайн требует Supabase: укажи ключи в <b>js/config.js</b> (см. README).</div>';
  else if (!Net.user) h += '<div class="panel">Войди по почте, чтобы играть онлайн.<br><br><button data-act="auth">Войти / Регистрация</button></div>';
  else h += '<div class="row grow split" style="gap:1em;min-height:0;align-items:stretch"><div class="panel grow"><div class="mut">Выбери бойца:</div><div class="grid pick">' + pickCards(d.chosen) + '</div></div><div class="panel side"><button class="gold" id="findb" data-act="find">Искать соперника</button> <button class="alt sm" id="cancb" data-act="cancelfind" style="display:none">Отмена</button><div id="mm" class="mut" style="margin:.5em 0">За победу +25 слив, за поражение +8.</div><b style="color:var(--gold)">Топ игроков</b><div id="lb" class="mut">загрузка…</div></div></div>';
  setUI(h); if (Net.enabled && Net.user) Net.leaderboard().then(rows => { const e = $('#lb'); if (e) e.innerHTML = rows.map((r, i) => (i+1) + '. ' + esc(r.nick) + ' — ' + r.ow).join('<br>') || 'пока пусто'; }).catch(() => { const e = $('#lb'); if (e) e.textContent = 'не удалось загрузить'; }); };

// ----- действия -----
const acts = {
  menu(){ Net.cancel(); go('menu'); }, story(){ go('story'); }, online(){ go('online'); }, shop(a){ go('shop', typeof a === 'string' && a ? a : undefined); }, profile(){ go('profile'); }, collection(){ go('collection'); }, help(){ go('help'); }, auth(){ go('auth'); },
  snd(){ Save.set(d => d.sound = !d.sound); Snd.init(); App.refresh(); },
  stage(i){ ui.stage(i); },
  pick(id){ Save.set(d => d.chosen = id); App.refresh(); },
  fight(i){ startStory(+i); },
  shoptab(t){ go('shop', t); }, chest(){ acts_chest(); }, closemodal(){ App.refresh(); },
  buyc(a){ const [tab, id] = a.split('|'), it = COSMETICS[tab].find(x => x.id === id), d = Save.d; if (d.plums < it.price) return; Snd.play('buy'); Save.set(d => { d.plums -= it.price; d.cos[tab].push(id); d.eq[tab === 'frames' ? 'frame' : tab === 'banners' ? 'banner' : 'title'] = id; }); App.refresh(); },
  equip(a){ const [tab, id] = a.split('|'); Save.set(d => d.eq[tab === 'frames' ? 'frame' : tab === 'banners' ? 'banner' : 'title'] = id); App.refresh(); },
  avatar(id){ Save.set(d => d.eq.avatar = id); App.refresh(); },
  savenick(){ const v = $('#nick').value.trim().slice(0,16) || 'Воин'; Save.set(d => d.nick = v); App.toast('Ник сохранён'); App.refresh(); },
  async login(){ const m = $('#amsg'); m.textContent = '…'; const { error } = await Net.signIn($('#em').value.trim(), $('#pw').value); if (error) m.textContent = 'Ошибка: ' + error.message; else { App.toast('Вы вошли'); } },
  async signup(){ const m = $('#amsg'), nick = $('#nk').value.trim().slice(0,16); if (nick) Save.set(d => d.nick = nick); m.textContent = '…'; const { data, error } = await Net.signUp($('#em').value.trim(), $('#pw').value, Save.d.nick); if (error) m.textContent = 'Ошибка: ' + error.message; else if (!data.session) m.textContent = 'Письмо отправлено — подтверди почту и войди.'; else App.toast('Аккаунт создан'); },
  async resetpw(){ const m = $('#amsg'), e = $('#em').value.trim(); if (!e){ m.textContent = 'Введи почту'; return; } const { error } = await Net.reset(e); m.textContent = error ? error.message : 'Письмо для сброса отправлено'; },
  async logout(){ await Net.signOut(); App.refresh(); }, async syncnow(){ await Net.push(); App.toast('Синхронизировано'); },
  find(){ const st = t => { const e = $('#mm'); if (e) e.textContent = t; }; $('#findb').disabled = true; $('#cancb').style.display = ''; Snd.init(); Net.findMatch(Save.d.chosen, st, info => startOnline(info)); },
  cancelfind(){ Net.cancel(); App.refresh(); },
  exitfight(){ if (confirm('Выйти из боя? Это будет поражение.')) endFightNow(); }
};
$('#ui').addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; Snd.init(); Snd.play('ui'); const fn = acts[el.dataset.act]; if (fn) fn(el.dataset.arg); });
$('#ui').addEventListener('change', e => { if (e.target.dataset.chg === 'era'){ App.era = +e.target.value; ui.shop(App.arg); } });

// ----- диалог -----
function startDialog(lines, cent, left, right, done){
  App.view = 'dialog'; $('#ui').innerHTML = ''; showHud(false);
  App.D = { lines, i:0, cent, done, typed:0, a:makeFighter(left,150,GY,1), b:makeFighter(right,330,GY,-1,{tint:left.id === right.id}) };
  $('#dlg').classList.add('on'); dlgShow();
}
function dlgShow(){ const D = App.D, L = D.lines[D.i]; D.typed = 0; D.full = L.text; $('#dlg').innerHTML = '<img class="dp pimg" src="' + pimg(L.who, 64, 64, true) + '"><div class="box"><div class="who">' + esc(L.who.name) + '</div><div class="tx"></div><div class="hint">нажми, чтобы продолжить</div></div>'; D.speaker = L.who; }
function dlgNext(){ const D = App.D; if (!D) return; if (D.typed < D.full.length){ D.typed = D.full.length; const t = $('#dlg .tx'); if (t) t.textContent = D.full; return; } D.i++; if (D.i >= D.lines.length){ $('#dlg').classList.remove('on'); $('#dlg').innerHTML = ''; const f = D.done; App.D = null; f(); } else dlgShow(); }
$('#dlg').addEventListener('pointerdown', () => { Snd.init(); dlgNext(); });
addEventListener('keydown', e => { if (App.view === 'dialog' && (e.code === 'Space' || e.code === 'Enter')){ e.preventDefault(); dlgNext(); } });

// ----- бой: HUD и сенсорное управление -----
function showHud(on){ $('#hud').classList.toggle('on', on); $('#touch').classList.toggle('on', on && touchMode()); if (!on){ $('#ann').innerHTML = ''; } }
function touchMode(){ return Input.touch || 'ontouchstart' in window || matchMedia('(pointer:coarse)').matches; }
function buildHud(F){
  const pips = () => '<div class="pips"><b></b><b></b></div>';
  $('#hud').innerHTML = '<div class="hb l"><div class="nm">' + esc(F.p.R.name) + '</div><div class="bar"><i id="hp1"></i></div>' + pips() + '</div><div id="tm">60</div><button id="exitb" data-x="1">Выход</button><div class="hb r"><div class="nm">' + esc(F.e.R.name) + '</div><div class="bar"><i id="hp2"></i></div>' + pips() + '</div>' +
    '<div id="abil">' + F.p.R.sp.map((s, i) => '<div class="ab" id="ab' + i + '"><b>' + ['L','U'][i] + '</b> ' + esc(s.name) + '<i></i></div>').join('') + '</div>';
  $('#exitb').onclick = () => acts.exitfight();
  const T = $('#touch'); T.innerHTML = '';
  const ar = d => '<i class="ar ' + d + '"></i>';
  const defs = [['tb-l',ar('l'),'l'],['tb-r',ar('r'),'r'],['tb-u','ПРЫЖОК','u'],['tb-d','БЛОК','d'],['tb-a1','УДАР','a1'],['tb-a2','СИЛА','a2'],['tb-s1','СПОСОБ<br>1','s1'],['tb-s2','СПОСОБ<br>2','s2']]; const els = {};
  defs.forEach(b => { const e = document.createElement('button'); e.className = b[0] + (b[2][0] === 's' ? ' gold' : b[2] === 'd' ? ' alt' : ''); e.innerHTML = b[1]; els[b[2]] = e;
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); Input.touch = true; Snd.init(); Input.down(b[2]); e.classList.add('on'); try { navigator.vibrate && navigator.vibrate(8); } catch(x){} e.setPointerCapture(ev.pointerId); });
    const up = () => { Input.up(b[2]); e.classList.remove('on'); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('lostpointercapture', up);
    if (b[2] === 'l' || b[2] === 'r') e.addEventListener('pointermove', ev => { // скольжение пальцем между стрелками
      const L = els.l.getBoundingClientRect(), R = els.r.getBoundingClientRect(), x = ev.clientX, y = ev.clientY, inn = (r) => x >= r.left && x <= r.right && y >= r.top - 20 && y <= r.bottom + 20;
      if (inn(R)){ Input.held.r = 1; Input.held.l = 0; els.r.classList.add('on'); els.l.classList.remove('on'); } else if (inn(L)){ Input.held.l = 1; Input.held.r = 0; els.l.classList.add('on'); els.r.classList.remove('on'); } });
    T.appendChild(e); });
}
function updateHud(F){
  $('#hp1').style.transform = 'scaleX(' + Math.max(0, F.p.hp/F.p.maxhp) + ')'; $('#hp2').style.transform = 'scaleX(' + Math.max(0, F.e.hp/F.e.maxhp) + ')';
  $('#tm').textContent = Math.max(0, Math.ceil(F.timer/60));
  document.querySelectorAll('.hb.l .pips b').forEach((b, i) => b.className = i < F.wins.p ? 'w' : ''); document.querySelectorAll('.hb.r .pips b').forEach((b, i) => b.className = i < F.wins.e ? 'w' : '');
  F.p.R.sp.forEach((s, i) => { const e = $('#ab' + i); if (!e) return; e.classList.toggle('cd', F.p.cd[i] > 0); e.querySelector('i').style.transform = 'scaleX(' + (1 - F.p.cd[i]/s.cd) + ')'; });
  const a = $('#ann'); if (a.dataset.t !== F.ann){ a.dataset.t = F.ann; a.innerHTML = F.ann ? '<span>' + esc(F.ann) + '</span>' : ''; }
}

// ----- режимы -----
function beginFight(opts){ Input.clear(); $('#ui').innerHTML = ''; const F = newFight(opts); App.F = F; App.view = 'fight'; if (F.net) netAttach(F); buildHud(F); showHud(true); updateHud(F); return F; }
function startStory(i){ const boss = RULERS[i], me = RMAP[Save.d.chosen]; Snd.init(); App.story = { i };
  startDialog([{ who:boss, text:boss.intro[0] }, { who:me, text:me.taunt }], boss.cent, me, boss, () => beginFight({ p:me, e:boss, cent:boss.cent, diff:Math.min(.95, .3 + i*.012), ePow:1 + i*.008, eHpMul:1 + i*.01, onEnd:storyEnd })); }
function endFightNow(){ const F = App.F; if (!F) return; F.over = true; if (F.net){ Net.send('leave',{}); onlineEnd({ won:false }, true); } else if (App.story) storyEnd({ won:false, quit:true }); else go('menu'); }
function storyEnd(r){ const i = App.story.i, boss = RULERS[i], me = RMAP[Save.d.chosen], d = Save.d; let rew = 0, first = false, finale = false;
  App.F = null; showHud(false); App.view = 'menu';
  if (r.won){ first = !d.cleared.includes(boss.id); rew = (first ? 60 + 6*i : 20) + (r.flawless ? 10 : 0);
    Save.set(d => { d.plums += rew; d.wins++; if (first){ d.cleared.push(boss.id); if (i === d.progress) d.progress = Math.min(RULERS.length, i + 1); } }); finale = first && d.cleared.length === RULERS.length; }
  else Save.set(d => d.losses++);
  const next = i + 1 < RULERS.length && Save.d.progress >= i + 1;
  setUI('<div style="margin:auto;text-align:center"><h1 style="font-size:2.2em;color:' + (r.won ? '#ffd23f' : '#d6262c') + '">' + (r.won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ') + '</h1><img class="pimg" style="height:10em;border:.2em solid #e8b84a" src="' + pimg(r.won ? me : boss, 64, 64, true) + '"><div class="big" style="margin:.4em 0">«' + esc(r.won ? me.win : boss.win) + '»</div>' +
    (r.won ? '<div class="big"><span class="plum"></span> +' + rew + ' слив' + (first ? ' (первая победа)' : '') + (r.flawless ? ' · безупречно +10' : '') + '</div>' : '') +
    (finale ? '<div style="margin:.5em;color:#7aff9a">Все правители побеждены! Вся история Руси — в твоих руках.</div>' : '') +
    '<div class="row" style="justify-content:center;margin-top:.8em">' + (!r.won ? '<button class="gold" data-act="fight" data-arg="' + i + '">Реванш</button>' : (next ? '<button class="gold" data-act="fight" data-arg="' + (i+1) + '">Следующий бой</button>' : '')) + '<button class="alt" data-act="story">К этапам</button><button class="alt" data-act="shop">В магазин</button><button class="alt" data-act="menu">Меню</button></div></div>', true); App.screen = 'result'; }
function startOnline(info){ Snd.init(); const me = RMAP[Save.d.chosen], opp = RMAP[info.opp.char] || RULERS[0]; App.story = null; App.oppNick = info.opp.nick;
  beginFight({ p:me, e:opp, cent:info.cent, diff:.5, net:{ side:info.side }, onEnd:r => onlineEnd(r) }); }
function onlineEnd(r, quit){ const won = r.won, rew = won ? 25 : 8; Net.cancel(); App.F = null; showHud(false); App.view = 'menu';
  Save.set(d => { d.plums += rew; if (won) d.ow++; else d.ol++; });
  setUI('<div style="margin:auto;text-align:center"><h1 style="font-size:2.2em;color:' + (won ? '#ffd23f' : '#d6262c') + '">' + (won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ') + '</h1><div class="big">Соперник: ' + esc(App.oppNick || '—') + '</div><div class="big" style="margin:.4em"><span class="plum"></span> +' + rew + ' слив</div><div class="row" style="justify-content:center;margin-top:.8em"><button class="gold" data-act="online">Ещё бой</button><button class="alt" data-act="menu">Меню</button></div></div>', true); }

// ----- главный цикл -----
const cv = $('#cv'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; let last = performance.now(), acc = 0, tick = 0;
const MENU_ROT = [9,14,11,19,15,10,20,16,12,18,13,17]; let menuIdx = 0, mfa, mfb, mfT = 0;
function menuSetup(){ const a = RULERS[Math.floor(Math.random()*RULERS.length)], b = RULERS[Math.floor(Math.random()*RULERS.length)]; mfa = makeFighter(a,170,GY,1); mfb = makeFighter(b,310,GY,-1,{tint:a.id === b.id}); }
menuSetup();
function update(){ tick++; fit();
  if (App.view === 'fight' && App.F){ fightStep(App.F); updateHud(App.F);
    if (App.F.net && App.F.phase === 'fight' && Net.lastRx && Date.now() - Net.lastRx > 8000 && !App.F.over){ App.F.over = true; App.toast('Соперник отключился'); onlineEnd({ won:true }); } }
  else if (App.view === 'dialog' && App.D){ const D = App.D; if (D.typed < D.full.length && tick % 2 === 0){ D.typed = Math.min(D.full.length, D.typed + 1); const t = $('#dlg .tx'); if (t) t.textContent = D.full.slice(0, D.typed); } }
  else { mfT++; if (mfT % 300 === 0){ menuIdx = (menuIdx+1) % MENU_ROT.length; if (mfT % 900 === 0) menuSetup(); }
    for (const f of [mfa, mfb]){ f.wt++; if (f.st !== 'idle'){ f.t++; if (f.t >= ATKDUR[f.st]){ f.st = 'idle'; f.t = 0; } } else if (Math.random() < .012){ f.st = Math.random() < .6 ? 'light' : 'heavy'; f.t = 0; } } }
}
function render(){ const time = tick;
  if (App.view === 'fight' && App.F) renderFight(ctx, App.F, time);
  else if (App.view === 'dialog' && App.D){ const D = App.D; drawScene(ctx, D.cent, time); const sp = D.speaker; for (const f of [D.a, D.b]){ f.wt++; f.vx = 0; f.y = GY - (f.R === sp ? Math.abs(Math.sin(time*.1))*2 : 0); drawFighter(ctx, f, time); } drawForeground(ctx, D.cent); ctx.globalAlpha = .3; RC(ctx, 0, 0, W, H, '#000'); ctx.globalAlpha = 1; }
  else { const cent = MENU_ROT[menuIdx]; drawScene(ctx, cent, time); mfa.x = 170; mfb.x = 310; for (const f of [mfa, mfb]) drawFighter(ctx, f, time); drawForeground(ctx, cent); }
}
function loop(now){ acc += Math.min(100, now - last); last = now; while (acc >= 1000/60){ update(); acc -= 1000/60; } render(); requestAnimationFrame(loop); }

Save.load(); Net.init(); ui.menu(); requestAnimationFrame(loop);
window.App = App; window.Save = Save; window.RULERS = RULERS;
