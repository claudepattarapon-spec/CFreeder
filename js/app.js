import { sb, esc, icon, toast, openSheet, confirmSheet, errMsg, setRemember, getRemember,
  getMyDevice, getTodayFed, nextMeal, until, ago, hhmm, hm, isOnline, secsSince, dayKey, startOfToday } from './api.js';
import { t, getLang, setLang } from './i18n.js';
import { FRAME_POLL_S, FRAME_STALE_S, CMD_UNCONFIRMED_S, CMD_LOCK_S } from './config.js';

const $app = document.getElementById('app');
let session = null;
let cleanup = [];            // ฟังก์ชันล้างของหน้าปัจจุบัน (timer, realtime)
const onLeave = fn => cleanup.push(fn);
const runCleanup = () => { cleanup.forEach(f => { try { f(); } catch {} }); cleanup = []; };

// ---------------------------------------------------------------- routing
const ROUTES = { login: viewLogin, reset: viewReset, home: viewHome, schedule: viewSchedule, history: viewHistory, settings: viewSettings };
const route = () => (location.hash.replace(/^#\/?/, '') || 'home');
export const go = r => { location.hash = '#/' + r; };

async function render() {
  runCleanup();
  let r = route();
  if (!ROUTES[r]) r = 'home';
  if (r !== 'reset') {
    if (!session && r !== 'login') return go('login');
    if (session && r === 'login') return go('home');
  }
  await ROUTES[r]();
}

sb.auth.onAuthStateChange((ev, s) => {
  session = s;
  if (ev === 'PASSWORD_RECOVERY') return go('reset');
  if (ev === 'SIGNED_OUT') go('login');
  if (ev === 'SIGNED_IN' && route() === 'login') go('home');
});
window.addEventListener('hashchange', render);

(async () => {
  const { data } = await sb.auth.getSession();
  session = data.session;
  render();
})();

// ---------------------------------------------------------------- shell
function langToggle() {
  return `<div class="seg" role="group" aria-label="${t('set.language')}">
    <button data-lang="th" class="${getLang() === 'th' ? 'on' : ''}">TH</button>
    <button data-lang="en" class="${getLang() === 'en' ? 'on' : ''}">EN</button></div>`;
}
function bindLang(root) {
  root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { setLang(b.dataset.lang); render(); });
}

function shell(active, inner) {
  const items = [['home', 'home', t('nav.home')], ['schedule', 'clock', t('nav.schedule')],
    ['history', 'list', t('nav.history')], ['settings', 'gear', t('nav.settings')]];
  const links = items.map(([k, ic, lb]) => `<a href="#/${k}" class="${k === active ? 'on' : ''}" ${k === active ? 'aria-current="page"' : ''}>${icon(ic)}<span>${lb}</span></a>`).join('');
  $app.innerHTML = `<div class="shell">
    <nav class="side"><div class="brand">${icon('cat')} CFreeder</div>${links}</nav>
    <main class="main"><div class="topbar"><div class="brand">${icon('cat')} CFreeder</div>${langToggle()}</div>${inner}</main>
    <nav class="tabbar">${links}</nav></div>`;
  bindLang($app);
}

function stateChip(online, label) {
  return `<span class="chip ${online ? 'ok' : 'err'}">${label ?? (online ? t('state.online') : t('state.offline'))}</span>`;
}

function noDeviceCard() {
  return `<div class="card stack"><h2>${t('noDevice.title')}</h2><p class="muted">${t('noDevice.sub')}</p>
    <button class="btn primary block" id="pairBtn">${t('noDevice.btn')}</button></div>`;
}
function bindPair() {
  const b = document.getElementById('pairBtn'); if (!b) return;
  b.onclick = () => {
    const s = openSheet(`<h2>${t('noDevice.title')}</h2><p class="muted">${t('noDevice.sub')}</p>
      <div class="stack" style="margin-top:12px">
      <label class="field"><span>${t('pair.code')}</span><input class="input" id="pc" autocapitalize="characters" autocomplete="off"></label>
      <label class="field"><span>${t('pair.pair')}</span><input class="input" id="pp" autocomplete="off"></label>
      <div class="err-txt hide" id="pe"></div></div>
      <div class="acts"><button class="btn" data-no>${t('common.cancel')}</button><button class="btn primary" data-ok>${t('noDevice.btn')}</button></div>`);
    s.el.querySelector('[data-no]').onclick = s.close;
    s.el.querySelector('[data-ok]').onclick = async () => {
      const { error } = await sb.rpc('pair_device', { p_code: s.el.querySelector('#pc').value, p_pair: s.el.querySelector('#pp').value });
      if (error) { const e = s.el.querySelector('#pe'); e.textContent = errMsg(error); e.classList.remove('hide'); return; }
      s.close(); toast(t('pair.ok')); render();
    };
  };
}

// ---------------------------------------------------------------- login / signup
async function viewLogin() {
  let mode = 'login';
  const draw = (err = '') => {
    const su = mode === 'signup';
    $app.innerHTML = `<div class="auth"><div class="langbar">${langToggle()}</div>
      <div class="logo">${icon('cat').replace('class="i"', 'class="i" style="width:44px;height:44px;color:var(--primary)"')}<b>CFreeder</b><span>${t('login.tagline')}</span></div>
      <div class="card stack">
        <div class="seg" style="display:flex"><button style="flex:1" data-m="login" class="${su ? '' : 'on'}">${t('login.title')}</button><button style="flex:1" data-m="signup" class="${su ? 'on' : ''}">${t('login.signup')}</button></div>
        <form id="f" class="stack" novalidate>
          <label class="field"><span>${su ? t('login.user') : t('login.userOrEmail')}</span><input class="input" id="u" autocomplete="username" autocapitalize="none" required></label>
          ${su ? `<label class="field"><span>${t('login.email')}</span><input class="input" id="e" type="email" autocomplete="email" required></label>` : ''}
          <label class="field"><span>${t('login.pass')}</span><div class="pw"><input class="input" id="p" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" required><button type="button" id="tg">${t('login.show')}</button></div></label>
          ${su ? `<label class="field"><span>${t('login.confirm')}</span><input class="input" id="p2" type="password" autocomplete="new-password" required></label>` : ''}
          ${su ? '' : `<div class="row between"><label class="row" style="min-height:44px"><input type="checkbox" id="rm" ${getRemember() ? 'checked' : ''}> ${t('login.remember')}</label><button type="button" class="link" id="fg">${t('login.forgot')}</button></div>`}
          <div class="err-txt ${err ? '' : 'hide'}" id="er" role="alert">${esc(err)}</div>
          <button class="btn primary block" type="submit">${su ? t('login.signup') : t('login.title')}</button>
        </form>
        <div class="divider">${t('login.or')}</div>
        <button class="btn block" id="gg"><svg class="i" viewBox="0 0 24 24" style="stroke:none"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 01-2 3v2.5h3.2c1.9-1.7 3-4.300 3-7.300z"/><path fill="#34A853" d="M12 22c2.700 0 5-.9 6.600-2.400l-3.200-2.500c-.9.600-2 1-3.400 1-2.600 0-4.800-1.800-5.600-4.100H3.100v2.600A10 10 0 0012 22z"/><path fill="#FBBC05" d="M6.400 14c-.2-.6-.3-1.300-.3-2s.1-1.400.3-2V7.400H3.100a10 10 0 000 9.200z"/><path fill="#EA4335" d="M12 5.900c1.500 0 2.800.5 3.800 1.500l2.800-2.800A10 10 0 003.100 7.400L6.400 10c.8-2.300 3-4.100 5.600-4.100z"/></svg>${t('login.google')}</button>
      </div></div>`;
    bindLang($app);
    $app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    $app.querySelector('#tg').onclick = e => {
      const p = $app.querySelector('#p'); const show = p.type === 'password';
      p.type = show ? 'text' : 'password'; e.target.textContent = show ? t('login.hide') : t('login.show');
    };
    $app.querySelector('#gg').onclick = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    const fg = $app.querySelector('#fg');
    if (fg) fg.onclick = async () => {
      const v = $app.querySelector('#u').value.trim();
      if (!v.includes('@')) return draw(t('login.askEmail'));
      await sb.auth.resetPasswordForEmail(v, { redirectTo: location.origin + location.pathname });
      toast(t('login.resetSent'));
    };
    $app.querySelector('#f').onsubmit = async ev => {
      ev.preventDefault();
      const u = $app.querySelector('#u').value.trim(), p = $app.querySelector('#p').value;
      const btn = ev.submitter; if (btn) btn.disabled = true;
      try {
        if (su) {
          const e = $app.querySelector('#e').value.trim(), p2 = $app.querySelector('#p2').value;
          if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(u)) return draw(t('login.errUser'));
          if (!/^\S+@\S+\.\S+$/.test(e)) return draw(t('login.errEmail'));
          if (p.length < 8) return draw(t('login.errShort'));
          if (p !== p2) return draw(t('login.errMismatch'));
          setRemember(true);
          const { data, error } = await sb.auth.signUp({ email: e, password: p, options: { data: { username: u.toLowerCase() } } });
          if (error) return draw(error.message);
          if (!data.session) { mode = 'login'; draw(); toast(t('login.checkMail')); }
        } else {
          setRemember($app.querySelector('#rm').checked);
          let email = u;
          if (!u.includes('@')) {
            const { data } = await sb.rpc('login_email', { p_username: u });
            if (!data) return draw(t('login.errBad'));
            email = data;
          }
          const { error } = await sb.auth.signInWithPassword({ email, password: p });
          if (error) return draw(/confirm/i.test(error.message) ? t('login.errConfirm') : t('login.errBad'));
        }
      } finally { if (btn) btn.disabled = false; }
    };
  };
  draw();
}

async function viewReset() {
  $app.innerHTML = `<div class="auth"><div class="card stack"><h2>${t('reset.title')}</h2>
    <label class="field"><span>${t('set.newPass')}</span><input class="input" id="p" type="password" autocomplete="new-password"></label>
    <div class="err-txt hide" id="er"></div>
    <button class="btn primary block" id="ok">${t('reset.save')}</button></div></div>`;
  $app.querySelector('#ok').onclick = async () => {
    const p = $app.querySelector('#p').value, er = $app.querySelector('#er');
    if (p.length < 8) { er.textContent = t('login.errShort'); er.classList.remove('hide'); return; }
    const { error } = await sb.auth.updateUser({ password: p });
    if (error) { er.textContent = error.message; er.classList.remove('hide'); return; }
    toast(t('reset.done')); go('home');
  };
}

// ---------------------------------------------------------------- home
async function viewHome() {
  shell('home', `<div class="muted">${t('common.loading')}</div>`);
  const dev = await getMyDevice();
  if (!dev) { shell('home', noDeviceCard()); bindPair(); return; }

  const [{ data: schedules }, { data: lastLog }] = await Promise.all([
    sb.from('schedules').select('*').eq('device_id', dev.id),
    sb.from('feed_log').select('*').eq('device_id', dev.id).order('at', { ascending: false }).limit(1)
  ]);
  const S = { dev, schedules: schedules || [], last: (lastLog || [])[0], fed: await getTodayFed(dev.id), amount: Math.min(20, dev.max_per_feed),
    water: 100, frameUrl: null, frameAt: null, cmd: null, lockUntil: 0, online: navigator.onLine };

  const camOnline = () => isOnline(S.dev.cam_last_seen);
  const boardOnline = () => isOnline(S.dev.last_seen);

  shell('home', `
    <div id="banner"></div>
    <div class="grid2"><div>
      <div class="card"><div class="row between" style="margin-bottom:12px"><h2 style="margin:0">${t('home.camera')}</h2><div id="camchip"></div></div>
        <div class="cam" id="cam"></div></div>
    </div><div>
      <div class="card"><div class="row between"><h2 style="margin:0">${t('home.board')}</h2><div id="bchip"></div></div><div class="muted" id="bseen" style="margin-top:4px"></div></div>
      <div class="card stack" id="feedcard"></div>
      <div class="card" id="nextcard"></div>
      <div class="card" id="foodcard"></div>
      <div class="card" id="lastcard"></div>
    </div></div>`);

  const $ = id => document.getElementById(id);

  // ---- ส่วนแสดงผล
  function drawStatus() {
    const on = boardOnline();
    $('bchip').innerHTML = stateChip(on);
    $('bseen').textContent = on ? t('home.seen', { x: ago(S.dev.last_seen) }) : t('home.seenAt', { x: ago(S.dev.last_seen) });
    $('banner').innerHTML = !S.online
      ? `<div class="banner info">${icon('warn')}<div><b>${t('home.noNet')}</b></div></div>`
      : on ? '' : `<div class="banner err">${icon('warn')}<div><b>${t('home.bannerTitle')}</b><span>${t('home.bannerSub')}</span></div></div>`;
    const co = camOnline();
    $('camchip').innerHTML = stateChip(co);
  }

  function drawCam() {
    const el = $('cam'); const co = camOnline();
    const age = S.frameAt ? secsSince(S.frameAt) : Infinity;
    const live = co && S.frameUrl && age <= FRAME_STALE_S;
    let h = '';
    if (S.frameUrl) h += `<img src="${S.frameUrl}" alt="">`;
    if (!S.frameUrl && co) h += `<div class="ov"><div class="spin"></div><div>${t('home.camLoading')}</div></div>`;
    if (!co) h += `<div class="ov">${icon('camera')}<b>${t('home.camOffTitle')}</b><span class="muted" style="color:#ddd">${t('home.camOffSub', { x: ago(S.dev.cam_last_seen) })}</span><button class="btn" id="camretry">${t('common.retry')}</button></div>`;
    if (S.frameUrl && co) h += `<div class="tag ${live ? 'live' : ''}">${live ? t('home.live') : t('home.frozen', { x: ago(S.frameAt) })}</div>`;
    h += `<div class="tools"><button id="snap" aria-label="${t('home.snapshot')}">${icon('camera')}</button><button id="rf" aria-label="${t('home.refresh')}">${icon('refresh')}</button><button id="fs" aria-label="${t('home.fullscreen')}">${icon('full')}</button></div>`;
    el.innerHTML = h;
    const rt = $('camretry'); if (rt) rt.onclick = pollFrame;
    $('rf').onclick = pollFrame;
    $('fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.());
    $('snap').onclick = () => {
      if (!S.frameUrl) return;
      const a = document.createElement('a'); a.href = S.frameUrl; a.download = `cfreeder-${Date.now()}.jpg`; a.click();
      toast(t('home.snapshotOk'));
    };
  }

  function drawFeed() {
    const el = $('feedcard'); const on = boardOnline();
    const c = S.cmd; const locked = Date.now() < S.lockUntil;
    const overDay = S.fed >= S.dev.max_per_day;
    const busy = c && ['sending', 'pending', 'dispensing', 'unconfirmed'].includes(c.phase);
    let status = '';
    if (c) {
      const unit = c.kind === 'feed' ? 'g' : 'ml';
      if (c.phase === 'sending') status = `<div class="status-box"><div class="spin"></div>${t('cmd.sending')}</div>`;
      else if (c.phase === 'pending') status = `<div class="status-box"><div class="spin"></div>${t('cmd.waiting')}</div>`;
      else if (c.phase === 'dispensing') status = `<div class="status-box"><div class="spin"></div>${t(c.kind === 'feed' ? 'cmd.dispensingFeed' : 'cmd.dispensingWater', { n: c.amount })}</div><p class="muted">${t('cmd.note')}</p>`;
      else if (c.phase === 'done') status = `<div class="status-box ok">${icon('check')}${t(c.kind === 'feed' ? 'cmd.successFeed' : 'cmd.successWater', { n: c.amount })}</div>`;
      else if (c.phase === 'failed') status = `<div class="status-box err">${icon('warn')}<div><b>${t('cmd.failed')}</b><div>${esc(c.error || '')}</div></div></div>`;
      else if (c.phase === 'unconfirmed') status = `<div class="status-box warn">${icon('warn')}<div>${t('cmd.unconfirmed')}</div></div>`;
      else if (c.phase === 'error') status = `<div class="status-box err">${icon('warn')}<div><b>${esc(c.error)}</b><div>${t('cmd.notSent')}</div></div></div>`;
    }
    const reason = !on ? t('home.offReason') : overDay ? t('home.limitReason', { b: S.dev.max_per_day }) : '';
    const off = !on || overDay || busy || locked;
    el.innerHTML = `<div class="row between"><h2 style="margin:0">${t('home.feedTitle')}</h2><span class="muted num">${t('home.today', { a: S.fed, b: S.dev.max_per_day })}</span></div>
      ${status}
      <button class="btn primary block feedbtn" id="feed" ${off ? 'disabled' : ''}>${icon('bowl')} ${t('home.feedBtn')}</button>
      <button class="btn block" id="water" ${!on || busy || locked ? 'disabled' : ''}>${icon('drop')} ${t('home.water')}</button>
      ${reason ? `<p class="muted" id="reason">${reason}</p>` : ''}
      ${on && !camOnline() ? `<p class="muted">${t('home.camOnlyNote')}</p>` : ''}`;
    $('feed').onclick = () => confirmCmd('feed');
    $('water').onclick = () => confirmCmd('water');
  }

  function drawInfo() {
    const nm = nextMeal(S.schedules);
    $('nextcard').innerHTML = `<div class="row between"><div><div class="muted">${t('home.next')}</div>
      ${nm ? `<div class="num" style="font-size:28px;font-weight:600">${hhmm(nm.at)} · ${nm.grams} g</div><div class="muted">${until(nm.at)}</div>` : `<div>${t('home.noNext')}</div>`}</div>
      <a class="icon-btn" href="#/schedule" aria-label="${t('nav.schedule')}">${icon('chev')}</a></div>`;
    const lv = S.dev.food_level; const n = { full: 4, half: 2, low: 1, empty: 0 }[lv];
    $('foodcard').innerHTML = lv ? `<div class="row between" style="margin-bottom:8px"><b>${t('home.food')}</b><span class="chip ${lv === 'full' || lv === 'half' ? 'ok' : lv === 'low' ? 'warn' : 'err'} nodot">${t('food.' + lv)}</span></div>
      <div class="meter ${lv === 'low' ? 'low' : lv === 'empty' ? 'empty' : ''}">${[0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
      <p class="muted" style="margin-top:8px">${t('home.foodEst', { x: ago(S.dev.food_level_at) })}</p>
      ${lv === 'low' || lv === 'empty' ? `<p style="color:var(--warn);margin-top:4px">${t('home.foodLowHint')}</p>` : ''}`
      : `<b>${t('home.food')}</b><p class="muted">${t('home.foodNone')}</p>`;
    const l = S.last;
    $('lastcard').innerHTML = `<div class="row between"><div><div class="muted">${l ? t('home.last', { x: ago(l.at) }) : t('home.lastNone')}</div>
      ${l ? `<div>${l.kind === 'feed' ? t('home.feedTitle') : t('home.water')} ${l.amount} ${l.kind === 'feed' ? 'g' : 'ml'} · ${logWord(l)}</div>` : ''}</div>
      <a class="link" href="#/history">${t('home.seeHistory')}</a></div>`;
  }
  const logWord = l => l.status === 'success' ? t('his.success') : l.status === 'failed' ? t('his.failed') : t('his.missed');

  // ---- ให้อาหาร / น้ำ
  function confirmCmd(kind) {
    let amt = kind === 'feed' ? S.amount : S.water;
    const step = kind === 'feed' ? 5 : 50, min = kind === 'feed' ? 5 : 50, max = kind === 'feed' ? S.dev.max_per_feed : 500;
    const unit = kind === 'feed' ? 'g' : 'ml';
    const s = openSheet(`<h2 id="ct"></h2><p class="muted" id="cs"></p>
      <div class="stepper" style="margin:20px 0"><button id="mi" aria-label="-">−</button><div class="v"><span id="av"></span><small> ${unit}</small></div><button id="pl" aria-label="+">+</button></div>
      <div class="acts"><button class="btn" data-no>${t('common.cancel')}</button><button class="btn primary" data-ok>${t('common.confirm')}</button></div>`);
    const upd = () => {
      s.el.querySelector('#av').textContent = amt;
      s.el.querySelector('#ct').textContent = t(kind === 'feed' ? 'home.confirmFeed' : 'home.confirmWater', { n: amt });
      s.el.querySelector('#cs').textContent = kind === 'feed' ? t('home.confirmFeedSub', { a: S.fed, b: S.dev.max_per_day, c: S.fed + amt }) : t('home.confirmWaterSub');
      s.el.querySelector('#mi').disabled = amt <= min;
      const over = kind === 'feed' && S.fed + amt > S.dev.max_per_day;
      s.el.querySelector('#pl').disabled = amt >= max;
      s.el.querySelector('[data-ok]').disabled = over;
    };
    s.el.querySelector('#mi').onclick = () => { amt = Math.max(min, amt - step); upd(); };
    s.el.querySelector('#pl').onclick = () => { amt = Math.min(max, amt + step); upd(); };
    s.el.querySelector('[data-no]').onclick = s.close;
    s.el.querySelector('[data-ok]').onclick = () => { if (kind === 'feed') S.amount = amt; else S.water = amt; s.close(); sendCmd(kind, amt); };
    upd();
  }

  async function sendCmd(kind, amount) {
    S.cmd = { kind, amount, phase: 'sending', t0: Date.now() }; drawFeed();
    const ctrl = setTimeout(() => { if (S.cmd && S.cmd.phase === 'sending') { S.cmd = { ...S.cmd, phase: 'error', error: t('common.error') }; drawFeed(); } }, 5000);
    const { data, error } = await sb.rpc('request_command', { p_kind: kind, p_amount: amount });
    clearTimeout(ctrl);
    if (!S.cmd || S.cmd.phase !== 'sending') return;
    if (error) { S.cmd = { ...S.cmd, phase: 'error', error: errMsg(error) }; drawFeed(); return; }
    S.cmd = { ...S.cmd, id: data, phase: 'pending', t0: Date.now() }; drawFeed();
  }

  async function applyCommand(row) {
    if (!S.cmd || S.cmd.id !== row.id) return;
    const phase = { pending: 'pending', dispensing: 'dispensing', done: 'done', failed: 'failed', expired: 'error' }[row.status];
    if (phase === S.cmd.phase) return;
    S.cmd = { ...S.cmd, phase, error: row.status === 'expired' ? t('err.device_offline') : row.error };
    if (phase === 'done') { S.lockUntil = Date.now() + CMD_LOCK_S * 1000; if (S.cmd.kind === 'feed') S.fed = await getTodayFed(S.dev.id); refreshLast(); setTimeout(() => { if (S.cmd?.phase === 'done') { S.cmd = null; } drawFeed(); }, CMD_LOCK_S * 1000); }
    if (phase === 'failed') refreshLast();
    drawFeed(); drawInfo();
  }
  async function refreshLast() {
    const { data } = await sb.from('feed_log').select('*').eq('device_id', S.dev.id).order('at', { ascending: false }).limit(1);
    S.last = (data || [])[0]; drawInfo();
  }

  // ---- กล้อง
  let polling = false;
  async function pollFrame() {
    if (polling || document.hidden) return; polling = true;
    try {
      const { data, error } = await sb.storage.from('cam').download(`${S.dev.device_code}/latest.jpg`, {}, { cache: 'no-store' });
      if (!error && data) {
        const url = URL.createObjectURL(data);
        if (S.frameUrl) URL.revokeObjectURL(S.frameUrl);
        S.frameUrl = url;
        S.frameAt = S.dev.cam_frame_at || new Date().toISOString();
      }
    } catch {} finally { polling = false; drawCam(); }
  }

  // ---- timers + realtime
  drawStatus(); drawCam(); drawFeed(); drawInfo(); pollFrame();
  const t1 = setInterval(pollFrame, FRAME_POLL_S * 1000);
  const t2 = setInterval(() => {
    drawStatus(); drawCam();
    const c = S.cmd;
    if (c && ['pending', 'dispensing'].includes(c.phase) && (Date.now() - c.t0) / 1000 > CMD_UNCONFIRMED_S) { S.cmd = { ...c, phase: 'unconfirmed' }; S.lockUntil = Date.now() + 60000; drawFeed(); }
    if (c && c.phase === 'unconfirmed' && Date.now() > S.lockUntil) { S.cmd = null; drawFeed(); }
  }, 1000);
  const t3 = setInterval(async () => { // สำรองกรณี realtime หลุด
    const d = await getMyDevice(); if (d) { S.dev = d; drawStatus(); drawInfo(); }
    if (S.cmd?.id && ['pending', 'dispensing'].includes(S.cmd.phase)) {
      const { data } = await sb.from('commands').select('*').eq('id', S.cmd.id).maybeSingle(); if (data) applyCommand(data);
    }
  }, 5000);
  const onNet = () => { S.online = navigator.onLine; drawStatus(); };
  window.addEventListener('online', onNet); window.addEventListener('offline', onNet);
  const ch = sb.channel('home-' + dev.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'devices', filter: `id=eq.${dev.id}` }, p => { S.dev = p.new; drawStatus(); drawInfo(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'commands', filter: `device_id=eq.${dev.id}` }, p => applyCommand(p.new))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'feed_log', filter: `device_id=eq.${dev.id}` }, async () => { S.fed = await getTodayFed(dev.id); refreshLast(); drawFeed(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules', filter: `device_id=eq.${dev.id}` }, async () => { const { data } = await sb.from('schedules').select('*').eq('device_id', dev.id); S.schedules = data || []; drawInfo(); })
    .subscribe();
  onLeave(() => { clearInterval(t1); clearInterval(t2); clearInterval(t3); sb.removeChannel(ch);
    window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet);
    if (S.frameUrl) URL.revokeObjectURL(S.frameUrl); });
}

// ---------------------------------------------------------------- schedule
async function viewSchedule() {
  shell('schedule', `<div class="muted">${t('common.loading')}</div>`);
  const dev = await getMyDevice();
  if (!dev) { shell('schedule', noDeviceCard()); bindPair(); return; }
  let list = [];
  const load = async () => { const { data } = await sb.from('schedules').select('*').eq('device_id', dev.id).order('at_time'); list = data || []; };
  await load();

  const daysLabel = d => d.length === 7 ? t('sch.everyDay') : [...d].sort().map(x => t('day.' + x)).join(' ');
  const draw = () => {
    const total = list.filter(x => x.enabled).reduce((a, s) => a + s.grams * 1, 0);
    shell('schedule', `<h1 style="margin-bottom:4px">${t('sch.title')}</h1>
      <p class="muted" style="margin-bottom:12px">${t('sch.summary', { n: list.length, g: total })} · ${t('sch.limit', { b: dev.max_per_day })}</p>
      ${total > dev.max_per_day ? `<div class="banner warn">${icon('warn')}<div><span>${t('sch.warnLimit', { b: dev.max_per_day })}</span></div></div>` : ''}
      <div class="banner info">${icon('warn')}<div><span>${t('sch.cloudNote')}</span></div></div>
      ${list.length === 0 ? `<div class="card empty"><b>${t('sch.empty')}</b>${t('sch.emptySub')}</div>` :
        `<div class="card">${list.map(s => `<div class="item"><button class="grow" style="text-align:left;min-height:56px" data-e="${s.id}">
          <div class="big num" style="${s.enabled ? '' : 'opacity:.45'}">${hm(s.at_time)}</div><div class="muted">${daysLabel(s.days)}</div></button>
          <span class="amt" style="${s.enabled ? '' : 'opacity:.45'}">${s.grams} g</span>
          <button class="switch ${s.enabled ? 'on' : ''}" role="switch" aria-checked="${s.enabled}" aria-label="${t('sch.toggle', { t: hm(s.at_time) })}" data-t="${s.id}"></button></div>`).join('')}</div>`}
      <button class="btn primary block" id="add" ${list.length >= 8 ? 'disabled' : ''}>${icon('plus')} ${t('sch.add')}</button>`);
    document.getElementById('add').onclick = () => edit(null);
    $app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => edit(list.find(x => x.id === b.dataset.e)));
    $app.querySelectorAll('[data-t]').forEach(b => b.onclick = async () => {
      const s = list.find(x => x.id === b.dataset.t);
      const { error } = await sb.from('schedules').update({ enabled: !s.enabled }).eq('id', s.id);
      if (error) return toast(errMsg(error));
      s.enabled = !s.enabled; draw();
    });
  };

  function edit(s) {
    const st = s ? { time: hm(s.at_time), days: [...s.days], grams: s.grams } : { time: '08:00', days: [0, 1, 2, 3, 4, 5, 6], grams: Math.min(20, dev.max_per_feed) };
    const sh = openSheet(`<h2>${s ? t('sch.edit') : t('sch.new')}</h2><div class="stack" style="margin-top:12px">
      <label class="field"><span>${t('sch.time')}</span><input class="input" type="time" id="tm" value="${st.time}"></label>
      <div><div class="muted" style="margin-bottom:6px">${t('sch.days')}</div><div class="days" id="ds">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" data-d="${d}" class="${st.days.includes(d) ? 'on' : ''}" aria-pressed="${st.days.includes(d)}">${t('day.' + d)}</button>`).join('')}</div></div>
      <div><div class="muted">${t('sch.amount')}</div><div class="stepper" style="margin-top:8px"><button id="mi">−</button><div class="v"><span id="av">${st.grams}</span><small> g</small></div><button id="pl">+</button></div></div>
      <div class="err-txt hide" id="er" role="alert"></div></div>
      <div class="acts"><button class="btn" data-no>${t('common.cancel')}</button><button class="btn primary" data-ok>${t('common.save')}</button></div>
      ${s ? `<button class="btn danger block" id="del" style="margin-top:12px">${t('sch.delete')}</button>` : ''}`);
    const el = sh.el, er = m => { const e = el.querySelector('#er'); e.textContent = m; e.classList.toggle('hide', !m); };
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const d = +b.dataset.d; st.days = st.days.includes(d) ? st.days.filter(x => x !== d) : [...st.days, d];
      b.classList.toggle('on'); b.setAttribute('aria-pressed', st.days.includes(d));
    });
    el.querySelector('#mi').onclick = () => { st.grams = Math.max(5, st.grams - 5); el.querySelector('#av').textContent = st.grams; };
    el.querySelector('#pl').onclick = () => { st.grams = Math.min(dev.max_per_feed, st.grams + 5); el.querySelector('#av').textContent = st.grams; };
    el.querySelector('[data-no]').onclick = sh.close;
    el.querySelector('[data-ok]').onclick = async () => {
      st.time = el.querySelector('#tm').value;
      if (!st.days.length) return er(t('sch.errDays'));
      if (list.some(x => hm(x.at_time) === st.time && x.id !== s?.id)) return er(t('sch.errDup'));
      const row = { device_id: dev.id, at_time: st.time, days: st.days, grams: st.grams };
      const { error } = s ? await sb.from('schedules').update(row).eq('id', s.id) : await sb.from('schedules').insert(row);
      if (error) return er(error.code === '23505' ? t('sch.errDup') : t('common.error'));
      sh.close(); await load(); draw(); toast(t('common.saved'));
    };
    const del = el.querySelector('#del');
    if (del) del.onclick = async () => {
      sh.close();
      if (!(await confirmSheet(t('sch.deleteQ'), t('sch.deleteSub'), t('sch.delete'), true))) return;
      const { error } = await sb.from('schedules').delete().eq('id', s.id);
      if (error) return toast(errMsg(error));
      await load(); draw();
    };
  }
  draw();
}

// ---------------------------------------------------------------- history
async function viewHistory() {
  shell('history', `<div class="muted">${t('common.loading')}</div>`);
  const dev = await getMyDevice();
  if (!dev) { shell('history', noDeviceCard()); bindPair(); return; }
  let range = '7', status = 'all', rows = [], more = true; const PAGE = 30;
  const since = () => { const d = startOfToday(); if (range === '7') d.setDate(d.getDate() - 6); if (range === '30') d.setDate(d.getDate() - 29); return d.toISOString(); };
  async function load(reset) {
    if (reset) { rows = []; more = true; }
    let q = sb.from('feed_log').select('*').eq('device_id', dev.id).gte('at', since()).order('at', { ascending: false }).range(rows.length, rows.length + PAGE - 1);
    if (status !== 'all') q = q.eq('status', status);
    const { data } = await q; rows = rows.concat(data || []); more = (data || []).length === PAGE;
  }
  const fed = await getTodayFed(dev.id);
  const { data: todayRows } = await sb.from('feed_log').select('kind,amount,status').eq('device_id', dev.id).gte('at', startOfToday().toISOString());
  const tr = todayRows || [];
  const nFeed = tr.filter(r => r.kind === 'feed' && r.status === 'success').length;
  const nMiss = tr.filter(r => r.status === 'missed').length;
  const water = tr.filter(r => r.kind === 'water' && r.status === 'success').reduce((a, r) => a + r.amount, 0);

  const dayLabel = ts => {
    const k = dayKey(ts); if (k === dayKey(Date.now())) return t('his.r.today');
    if (k === dayKey(Date.now() - 864e5)) return t('his.yesterday');
    return new Date(ts).toLocaleDateString(getLang() === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short' });
  };
  const draw = () => {
    let h = '', cur = '';
    for (const r of rows) {
      const k = dayKey(r.at);
      if (k !== cur) { cur = k; h += `<div class="muted" style="margin:16px 0 4px;font-weight:600">${dayLabel(r.at)}</div>`; }
      const ok = r.status === 'success', miss = r.status === 'missed';
      const title = r.kind === 'water' ? t('his.waterManual') : `${r.source === 'manual' ? t('his.manual') : t('his.scheduled')}`;
      h += `<div class="item"><span class="num" style="min-width:52px;font-weight:600">${hhmm(r.at)}</span>
        <div class="grow">${title}${r.note ? `<div class="muted">${r.note === 'device_offline' ? t('his.deviceOffline') : esc(r.note)}</div>` : ''}</div>
        <span class="amt">${r.amount} ${r.kind === 'feed' ? 'g' : 'ml'}</span>
        <span class="chip ${ok ? 'ok' : miss ? 'warn' : 'err'}">${ok ? t('his.success') : miss ? t('his.missed') : t('his.failed')}</span></div>`;
    }
    const filtered = range !== '7' || status !== 'all';
    $app.querySelector('#list').innerHTML = rows.length ? `<div class="card">${h}</div>${more ? `<button class="btn block" id="more">${t('his.more')}</button>` : ''}`
      : `<div class="card empty"><b>${filtered ? t('his.noMatch') : t('his.empty')}</b>${filtered ? `<button class="link" id="clr">${t('his.clearFilter')}</button>` : ''}</div>`;
    const m = $app.querySelector('#more'); if (m) m.onclick = async () => { await load(false); draw(); };
    const c = $app.querySelector('#clr'); if (c) c.onclick = async () => { range = '7'; status = 'all'; await reload(); };
  };
  const seg = (name, cur, opts) => `<div class="seg" data-g="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  async function reload() {
    shell('history', `<h1 style="margin-bottom:12px">${t('his.title')}</h1>
      <div class="card"><div class="muted">${t('his.todayFed')}</div><div class="num" style="font-size:32px;font-weight:600">${fed} g</div>
        <div class="muted">${t('his.times', { n: nFeed })}${nMiss ? ' · ' + t('his.missedN', { n: nMiss }) : ''}${water ? ' · ' + t('his.waterN', { n: water }) : ''}</div></div>
      <div class="row" style="flex-wrap:wrap;margin-bottom:8px">${seg('range', range, [['today', t('his.r.today')], ['7', t('his.r.7')], ['30', t('his.r.30')]])}
        ${seg('status', status, [['all', t('his.all')], ['success', t('his.success')], ['failed', t('his.failed')], ['missed', t('his.missed')]])}</div>
      <div id="list"><div class="muted">${t('common.loading')}</div></div>`);
    $app.querySelectorAll('[data-g]').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = async () => {
      if (g.dataset.g === 'range') range = b.dataset.v; else status = b.dataset.v; await reload();
    }));
    await load(true); draw();
  }
  await reload();
  const ch = sb.channel('his-' + dev.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'feed_log', filter: `device_id=eq.${dev.id}` }, async () => { await load(true); draw(); }).subscribe();
  onLeave(() => sb.removeChannel(ch));
}

// ---------------------------------------------------------------- settings
async function viewSettings() {
  shell('settings', `<div class="muted">${t('common.loading')}</div>`);
  const dev = await getMyDevice();
  const { data: prof } = await sb.from('profiles').select('username').maybeSingle();
  const email = session?.user?.email || '';
  const sig = r => r == null ? '–' : r >= -60 ? t('set.signal.good') : r >= -75 ? t('set.signal.fair') : t('set.signal.weak');

  const draw = () => {
    const on = dev && isOnline(dev.last_seen), co = dev && isOnline(dev.cam_last_seen);
    shell('settings', `<h1 style="margin-bottom:12px">${t('set.title')}</h1>
    <div class="grid2"><div>
      ${dev ? `<div class="card"><h2>${t('set.device')}</h2>
        <div class="kv"><span>${t('set.deviceId')}</span><b>${esc(dev.device_code)}</b></div>
        <div class="kv"><span>${t('set.status')}</span>${stateChip(on)}</div>
        <div class="kv"><span>${t('set.wifi')}</span><span>${esc(dev.wifi_ssid || '–')} · ${sig(dev.wifi_rssi)}</span></div>
        <div class="kv"><span>${t('set.lastSeen')}</span><span>${ago(dev.last_seen)}</span></div>
        <p class="muted" style="margin:8px 0">${t('set.wifiNote')}</p>
        <div class="row"><button class="btn" id="chk">${t('set.check')}</button><button class="btn danger" id="unpair">${t('set.repair')}</button></div></div>
      <div class="card"><h2>${t('set.cam')}</h2>
        <div class="kv"><span>${t('set.status')}</span>${stateChip(co)}</div>
        <div class="kv"><span>${t('set.camFrame')}</span><span>${ago(dev.cam_frame_at)}</span></div></div>
      <div class="card"><h2>${t('set.limits')}</h2>
        <label class="field"><span>${t('set.maxFeed')} (g)</span><input class="input" id="mf" type="number" min="5" max="200" step="5" value="${dev.max_per_feed}"></label>
        <label class="field" style="margin-top:12px"><span>${t('set.maxDay')} (g)</span><input class="input" id="md" type="number" min="5" max="1000" step="5" value="${dev.max_per_day}"></label>
        <button class="btn primary block" id="sl" style="margin-top:12px">${t('common.save')}</button></div>` : noDeviceCard()}
    </div><div>
      <div class="card"><h2>${t('set.language')}</h2>${langToggle()}</div>
      <div class="card"><h2>${t('set.account')}</h2>
        <div class="kv"><span>${t('set.username')}</span><b>${esc(prof?.username || '–')}</b></div>
        <div class="kv"><span>${t('set.email')}</span><span>${esc(email)}</span></div>
        <div class="stack" style="margin-top:12px"><button class="btn block" id="cp">${t('set.changePass')}</button>
        <button class="btn danger block" id="lo">${icon('logout')} ${t('set.logout')}</button></div></div>
    </div></div>`);
    bindPair();
    const chk = document.getElementById('chk');
    if (chk) chk.onclick = async () => {
      chk.disabled = true; chk.textContent = t('set.checking');
      const d = await getMyDevice(); if (d) Object.assign(dev, d); draw();
    };
    const up = document.getElementById('unpair');
    if (up) up.onclick = async () => {
      if (!(await confirmSheet(t('set.repairQ'), t('set.repairSub'), t('set.repair'), true))) return;
      await sb.rpc('unpair_device'); go('home'); render();
    };
    const sl = document.getElementById('sl');
    if (sl) sl.onclick = async () => {
      const mf = +document.getElementById('mf').value, md = +document.getElementById('md').value;
      if (!(mf >= 5 && mf <= 200 && md >= 5 && md <= 1000)) return toast(t('common.error'));
      const { error } = await sb.from('devices').update({ max_per_feed: mf, max_per_day: md }).eq('id', dev.id);
      if (error) return toast(t('common.error'));
      dev.max_per_feed = mf; dev.max_per_day = md; toast(t('common.saved'));
    };
    document.getElementById('cp').onclick = () => {
      const s = openSheet(`<h2>${t('set.changePass')}</h2><label class="field" style="margin-top:12px"><span>${t('set.newPass')}</span><input class="input" id="np" type="password" autocomplete="new-password"></label>
        <div class="err-txt hide" id="er"></div><div class="acts"><button class="btn" data-no>${t('common.cancel')}</button><button class="btn primary" data-ok>${t('common.save')}</button></div>`);
      s.el.querySelector('[data-no]').onclick = s.close;
      s.el.querySelector('[data-ok]').onclick = async () => {
        const p = s.el.querySelector('#np').value, er = s.el.querySelector('#er');
        if (p.length < 8) { er.textContent = t('login.errShort'); er.classList.remove('hide'); return; }
        const { error } = await sb.auth.updateUser({ password: p });
        if (error) { er.textContent = error.message; er.classList.remove('hide'); return; }
        s.close(); toast(t('common.saved'));
      };
    };
    document.getElementById('lo').onclick = async () => {
      if (await confirmSheet(t('set.logoutQ'), '', t('set.logout'), true)) await sb.auth.signOut();
    };
  };
  draw();
  if (dev) {
    const ch = sb.channel('set-' + dev.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'devices', filter: `id=eq.${dev.id}` }, p => { Object.assign(dev, p.new); if (!document.getElementById('modal').firstChild) draw(); }).subscribe();
    onLeave(() => sb.removeChannel(ch));
  }
}
