import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY, ONLINE_WINDOW_S } from './config.js';
import { t } from './i18n.js';

// "จำฉันไว้": เปิด = localStorage, ปิด = sessionStorage (ปิดแท็บแล้วออกจากระบบ)
const store = {
  _s: () => (localStorage.getItem('cf_remember') === '0' ? sessionStorage : localStorage),
  getItem(k) { return localStorage.getItem(k) ?? sessionStorage.getItem(k); },
  setItem(k, v) { localStorage.removeItem(k); sessionStorage.removeItem(k); this._s().setItem(k, v); },
  removeItem(k) { localStorage.removeItem(k); sessionStorage.removeItem(k); }
};
export function setRemember(on) { localStorage.setItem('cf_remember', on ? '1' : '0'); }
export const getRemember = () => localStorage.getItem('cf_remember') !== '0';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: store, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

// ---------- helpers
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const secsSince = ts => (ts ? (Date.now() - new Date(ts).getTime()) / 1000 : Infinity);
export const isOnline = (ts, win = ONLINE_WINDOW_S) => secsSince(ts) <= win;

export function ago(ts) {
  const s = secsSince(ts);
  if (!isFinite(s)) return t('home.neverSeen');
  if (s < 10) return t('time.now');
  if (s < 60) return t('time.s', { n: Math.floor(s) });
  if (s < 3600) return t('time.m', { n: Math.floor(s / 60) });
  if (s < 86400) return t('time.h', { n: Math.floor(s / 3600) });
  return t('time.d', { n: Math.floor(s / 86400) });
}
export const hhmm = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
export const hm = s => String(s).slice(0, 5);
export const dayKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
export const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export function errMsg(e) {
  const m = (e && e.message) || '';
  for (const k of ['device_offline', 'busy', 'over_feed_limit', 'over_day_limit', 'no_device', 'bad_amount', 'pair_failed', 'already_paired'])
    if (m.includes(k)) return t('err.' + k);
  return t('common.error');
}

// ---------- data
export async function getMyDevice() {
  const { data } = await sb.from('devices').select('*').maybeSingle();
  return data;
}
export async function getTodayFed(deviceId) {
  const { data } = await sb.from('feed_log').select('amount')
    .eq('device_id', deviceId).eq('kind', 'feed').eq('status', 'success').gte('at', startOfToday().toISOString());
  return (data || []).reduce((a, r) => a + r.amount, 0);
}

// มื้อถัดไปจากตารางเวลา (เวลาของเบราว์เซอร์ ซึ่งปกติตรงกับเขตเวลาของเครื่อง)
export function nextMeal(schedules) {
  const now = new Date(); let best = null;
  for (const s of schedules.filter(x => x.enabled)) {
    const [h, m] = s.at_time.split(':').map(Number);
    for (let add = 0; add < 8; add++) {
      const d = new Date(now); d.setDate(d.getDate() + add); d.setHours(h, m, 0, 0);
      if (d > now && s.days.includes(d.getDay())) { if (!best || d < best.at) best = { at: d, grams: s.grams }; break; }
    }
  }
  return best;
}
export function until(d) {
  const m = Math.max(1, Math.round((d - Date.now()) / 60000));
  if (m < 60) return t('time.inM', { n: m });
  if (m < 1440) return t('time.inH', { n: Math.round(m / 60) });
  return t('time.inD', { n: Math.round(m / 1440) });
}

// ---------- UI helpers
const ICONS = {
  home: '<path d="M5 9v11h14V9"/><path d="M3 10l9-7 9 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  bowl: '<path d="M4 11h16a8 8 0 01-16 0z"/><path d="M9 7c0-1.5 1-2 1-3.5M14 7c0-1.5 1-2 1-3.5"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  refresh: '<path d="M20 11a8 8 0 00-14.5-4M4 4v4h4M4 13a8 8 0 0014.5 4M20 20v-4h-4"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  cat: '<path d="M5 4l3 3h8l3-3v9a7 7 0 01-14 0z"/><path d="M9.5 12h.01M14.5 12h.01"/>'
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

export function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// modal/sheet: คืน {el, close}
export function openSheet(html, { dismissible = true } = {}) {
  const host = document.getElementById('modal');
  host.innerHTML = `<div class="scrim" role="dialog" aria-modal="true"><div class="sheet">${html}</div></div>`;
  const scrim = host.firstElementChild;
  const close = () => { host.innerHTML = ''; };
  if (dismissible) scrim.addEventListener('click', e => { if (e.target === scrim) close(); });
  return { el: scrim.firstElementChild, close };
}

export function confirmSheet(title, sub, okLabel, danger = false) {
  return new Promise(res => {
    const s = openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(sub || '')}</p>
      <div class="acts"><button class="btn" data-no>${t('common.cancel')}</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div>`);
    s.el.querySelector('[data-no]').onclick = () => { s.close(); res(false); };
    s.el.querySelector('[data-ok]').onclick = () => { s.close(); res(true); };
  });
}
