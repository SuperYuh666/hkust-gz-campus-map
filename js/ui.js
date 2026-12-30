// DOM user interface: building list / legend and search, info panel, light & time panel, about dialog,
// tooltip, hints, compass, zoom, scale bar, keyboard shortcuts and the loading screen.
import { SOURCES, CATEGORIES, FEATURES, CAMPUS_FACTS } from './data/campus-info.js';
import { formatClock, sunCrossing, solarPosition, smoothstep } from './render/sky.js';
import { ringArea } from './geo-utils.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SVGNS = 'http://www.w3.org/2000/svg';
const icon = (id, cls = 'ic') => {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(SVGNS, 'use');
  u.setAttribute('href', `#${id}`);
  s.appendChild(u);
  return s;
};
const media = (q) => window.matchMedia?.(q).matches ?? false;
const COARSE = media('(pointer: coarse)');
const isMobile = () => media('(max-width: 820px)');
/** What can be done while walking: with the mouse held by the picture, with the mouse free, with two thumbs. */
const WALKING = {
  held: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>移动<i></i><kbd>Shift</kbd>奔跑<i></i><kbd>空格</kbd>跳<i></i><kbd>C</kbd>蹲<i></i><kbd>滚轮</kbd>视野<i></i><kbd>右键</kbd>放大<i></i><kbd>F</kbd>查看建筑<i></i><kbd>Esc</kbd>松开鼠标',
  free: '单击画面 用鼠标环顾<i></i><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>移动<i></i><kbd>Shift</kbd>奔跑<i></i><kbd>Q</kbd><kbd>E</kbd>转身<i></i><kbd>Esc</kbd>退出漫游',
  touch: '左侧 推着走<i></i>右侧 环顾<i></i>双击右侧 跳',
};
const norm = (s) => s.toLowerCase().replace(/[\s（）()·・,，、]/g, '');
const BUILDING_TYPES = new Set(['wing', 'library', 'podium', 'link', 'admin', 'uac', 'gym', 'grandstand', 'utility', 'dorm', 'faculty', 'small']);
const PRESETS = [['dawn', '清晨'], ['morning', '上午'], ['noon', '正午'], ['afternoon', '午后'], ['dusk', '黄昏'], ['night', '夜晚']];
const SEASONS = [['spring', '春分'], ['summer', '夏至'], ['autumn', '秋分'], ['winter', '冬至'], ['today', '今天']];
const SEASON_DATES = { spring: [2, 20], summer: [5, 21], autumn: [8, 23], winter: [11, 21] };
const fmtNum = (n) => Math.round(n).toLocaleString('zh-CN');

/** Title of a source, linked if it is published. */
function sourceTitle(s) {
  if (!s.url) return el('span', null, s.title);
  const a = el('a', null, s.title);
  a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}

/** Wrap the first case-insensitive occurrence of q in a <mark>. */
function highlightInto(node, text, q) {
  node.replaceChildren();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) { node.textContent = text; return; }
  node.append(text.slice(0, i), el('mark', null, text.slice(i, i + q.length)), text.slice(i + q.length));
}

export class UI {
  // ---------------------------------------------------------------- loading screen (static: used before the app exists)
  static loadingProgress(f, text) {
    const pct = Math.round(Math.max(0.04, Math.min(1, f)) * 100);
    const fill = $('#load-fill');
    if (fill) fill.style.transform = `translateX(${pct - 100}%)`;
    $('.load-bar')?.setAttribute('aria-valuenow', String(pct));
    if (text) { const s = $('#load-stage'); if (s) s.textContent = text.replace(/…?$/, '…'); }
  }

  static loadingFailed(err) {
    document.body.classList.remove('loading');
    $('#loading')?.classList.add('done');
    const box = $('#fallback');
    if (!box) return;
    box.hidden = false; box.querySelector('.err').textContent = String(err && err.message ? err.message : err);
    if (typeof err === 'string') { box.querySelector('h2').textContent = '画面中断了'; box.querySelector('p').hidden = true; } // it had been running
  }

  constructor(app) {
    this.app = app;
    this.listItems = new Map();
    this.tooltip = $('#tooltip');
    this.timeAnim = null;
    this.kbIndex = -1;
    this.buildList();
    this.bindSearch();
    this.buildAbout();
    this.bindToolbar();
    this.buildLightPanel();
    this.bindKeys();
    this.initHint();
  }

  // ---------------------------------------------------------------- building list / legend
  buildList() {
    const list = $('#feature-list');
    const byCat = new Map(Object.keys(CATEGORIES).map((k) => [k, []]));
    for (const f of FEATURES) if (f.list !== false && byCat.has(f.cat)) byCat.get(f.cat).push(f);
    for (const [cat, feats] of byCat) {
      if (!feats.length) continue;
      const c = CATEGORIES[cat];
      const sec = el('section', 'cat');
      sec.dataset.cat = cat;
      sec.style.setProperty('--c', c.color);
      const head = el('button', 'cat-head');
      head.type = 'button';
      head.append(el('span', 'dot'), el('span', 'cat-zh', c.zh), el('span', 'cat-en', c.en), el('span', 'count', String(feats.length)), icon('i-chev', 'ic chev'));
      head.setAttribute('aria-expanded', 'true');
      head.addEventListener('click', () => {
        const collapsed = sec.classList.toggle('collapsed');
        head.setAttribute('aria-expanded', String(!collapsed));
      });
      sec.appendChild(head);
      const ul = el('ul', 'items');
      for (const f of feats) {
        const li = el('li');
        const b = el('button', 'item');
        b.type = 'button';
        const zh = el('span', 'i-zh', f.zh), code = el('span', 'i-code', f.code || ''), en = el('span', 'i-en', f.en);
        b.append(zh, code, en);
        b.addEventListener('click', () => this.app.select(f.key, { fly: true }));
        b.addEventListener('pointerenter', () => this.app.setHover(f.key));
        b.addEventListener('pointerleave', () => this.app.setHover(null));
        li.appendChild(b);
        ul.appendChild(li);
        this.listItems.set(f.key, { f, li, b, zh, en, sec, text: norm(`${f.zh} ${f.en} ${f.code || ''} ${f.key} ${f.alias || ''}`) });
      }
      sec.appendChild(ul);
      list.appendChild(sec);
    }
    $('#sidebar-toggle').addEventListener('click', () => this.setSidebar(document.body.classList.contains('sidebar-collapsed')));
    this.setSidebar(!document.body.classList.contains('sidebar-collapsed'));
  }

  setSidebar(open) {
    document.body.classList.toggle('sidebar-collapsed', !open);
    $('#sidebar-toggle').setAttribute('aria-expanded', String(open));
    if (open && isMobile()) this.closeLight();
  }

  bindSearch() {
    const input = $('#search');
    input.addEventListener('input', () => this.filter(input.value));
    input.addEventListener('keydown', (e) => {
      const vis = this.visibleItems();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!vis.length) return;
        this.kbIndex = (this.kbIndex + (e.key === 'ArrowDown' ? 1 : -1) + vis.length) % vis.length;
        this.markKb(vis);
      } else if (e.key === 'Enter') {
        const it = vis[Math.max(0, this.kbIndex)];
        if (it) { this.app.select(it.f.key, { fly: true }); input.blur(); }
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        if (input.value) { input.value = ''; this.filter(''); } else input.blur();
      }
    });
  }

  visibleItems() { return [...this.listItems.values()].filter((it) => !it.li.hidden && !it.sec.hidden); }

  markKb(vis = this.visibleItems()) {
    vis.forEach((it, i) => it.b.classList.toggle('kb', i === this.kbIndex));
    vis[this.kbIndex]?.b.scrollIntoView({ block: 'nearest' });
  }

  filter(raw) {
    const q = norm(raw.trim());
    const qRaw = raw.trim().toLowerCase();
    let n = 0;
    for (const it of this.listItems.values()) {
      const hit = !q || it.text.includes(q);
      it.li.hidden = !hit;
      if (hit) n++;
      highlightInto(it.zh, it.f.zh, q ? qRaw : '');
      highlightInto(it.en, it.f.en, q ? qRaw : '');
      it.b.classList.remove('kb');
    }
    for (const sec of $('#feature-list').querySelectorAll('section.cat')) {
      sec.hidden = ![...sec.querySelectorAll('li')].some((li) => !li.hidden);
      if (q) sec.classList.remove('collapsed');
    }
    this.kbIndex = q && n ? 0 : -1;
    if (q && n) this.markKb();
    const meta = $('#search-meta');
    meta.hidden = !q || !n;
    if (q && n) meta.innerHTML = `找到 <b>${n}</b> 个结果 · <kbd>↑</kbd><kbd>↓</kbd> 选择 · <kbd>Enter</kbd> 打开`;
    $('#search-empty').hidden = !(q && !n);
    $('#feature-list').hidden = !!(q && !n);
  }

  markSelected(key) {
    for (const [k, { b }] of this.listItems) b.classList.toggle('active', k === key);
    const it = this.listItems.get(key);
    if (it && !document.body.classList.contains('sidebar-collapsed')) it.b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---------------------------------------------------------------- info panel
  showInfo(f) {
    const p = $('#info');
    if (!f) { p.setAttribute('aria-hidden', 'true'); return; }
    const c = CATEGORIES[f.cat];
    p.style.setProperty('--c', c.color);
    const chip = $('#info-cat');
    chip.style.setProperty('--c', c.color);
    chip.querySelector('span').textContent = `${c.zh} · ${c.en}`;
    $('#info-title').textContent = f.zh;
    $('#info-en').textContent = f.en;
    this.fillMeta(f);
    $('#info-desc').textContent = f.desc || '';
    $('#info-desc').hidden = !f.desc;
    const facts = $('#info-facts');
    facts.replaceChildren(...(f.facts || []).map((t) => el('li', null, t)));
    facts.hidden = !(f.facts && f.facts.length);
    $('#info-approx').textContent = f.approx || '';
    $('.approx').hidden = !f.approx;
    const src = $('#info-sources');
    src.replaceChildren();
    for (const k of f.src || []) {
      const s = SOURCES[k];
      if (!s) continue;
      const li = el('li');
      let host = '';
      try { host = new URL(s.url).hostname.replace(/^www\./, ''); } catch { /* keep empty */ }
      li.append(sourceTitle(s), el('span', 'host', host));
      src.appendChild(li);
    }
    $('.srcs').hidden = !src.children.length;
    const wasOpen = p.getAttribute('aria-hidden') === 'false';
    p.setAttribute('aria-hidden', 'false');
    $('.info-scroll', p).scrollTop = 0;
    if (wasOpen) { p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); }
    if (isMobile()) { this.setSidebar(false); this.closeLight(); }
  }

  fillMeta(f) {
    const meta = $('#info-meta');
    meta.replaceChildren();
    const add = (label, value, cls = '') => { const m = el('span', `meta ${cls}`); m.append(label, el('b', null, value)); meta.appendChild(m); };
    if (f.code) add('编号', f.code, 'code');
    if (f.floors || f.levels) add('层数', `${f.floors || f.levels} 层`);
    const isBuilding = BUILDING_TYPES.has(f.type);
    const info = this.app.featureInfo(f.key);
    if (isBuilding && info.height) add('建模高度', `≈ ${Math.round(info.height)} m`);
    const rings = this.app.builder.footprints.get(f.key);
    if (rings && (isBuilding || f.type === 'area')) {
      const area = rings.reduce((s, r) => s + Math.abs(ringArea(r)), 0);
      if (area > 30) add(isBuilding ? '轮廓面积' : '场地面积', area >= 10000 ? `≈ ${(area / 10000).toFixed(2)} 公顷` : `≈ ${fmtNum(Math.round(area / 10) * 10)} m²`);
    }
  }

  // ---------------------------------------------------------------- about dialog
  buildAbout() {
    const facts = $('#about-facts');
    for (const [k, v] of CAMPUS_FACTS) {
      const tr = el('tr');
      tr.append(el('th', null, k), el('td', null, v));
      facts.appendChild(tr);
    }
    const src = $('#about-sources');
    for (const s of Object.values(SOURCES)) {
      const li = el('li');
      li.append(sourceTitle(s), el('div', 'src-note', s.note));
      src.appendChild(li);
    }
    const dlg = $('#about');
    $('#btn-about').addEventListener('click', () => this.openAbout());
    $('#about-close').addEventListener('click', () => this.closeAbout());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) this.closeAbout(); });
    $('#note-link').addEventListener('click', (e) => { e.preventDefault(); this.openAbout(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [...dlg.querySelectorAll('a[href], button')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  openAbout() {
    this.lastFocus = document.activeElement;
    $('#about').hidden = false;
    $('#about .modal-body').scrollTop = 0;
    $('#about-close').focus();
  }

  closeAbout() {
    $('#about').hidden = true;
    this.lastFocus?.focus?.();
  }

  // ---------------------------------------------------------------- toolbar & panels
  bindToolbar() {
    const app = this.app;
    $('#btn-reset').addEventListener('click', () => app.resetView());
    $('#btn-top').addEventListener('click', () => app.topView());
    $('#btn-walk').addEventListener('click', () => { app.toggleWalk(); this.takeMouse(); });
    $('#btn-labels').addEventListener('click', () => this.toggleLabels());
    $('#btn-trees').addEventListener('click', (e) => {
      const on = e.currentTarget.classList.toggle('on');
      e.currentTarget.setAttribute('aria-pressed', String(on));
      app.setTreesVisible(on);
    });
    $('#btn-light').addEventListener('click', () => this.toggleLight());
    $('#info-close').addEventListener('click', () => app.select(null));
    $('#info-fly').addEventListener('click', () => { if (app.selected) app.flyTo(app.selected); });
    $('#info-walk').addEventListener('click', () => { if (app.selected) app.walkAt(app.selected); this.takeMouse(); });
    $('#info-share').addEventListener('click', () => this.copyLink());
    $('#compass').addEventListener('click', () => app.faceNorth());
    $('#zoom-in').addEventListener('click', () => app.zoomBy(0.6));
    $('#zoom-out').addEventListener('click', () => app.zoomBy(1.65));
  }

  toggleLabels() {
    const b = $('#btn-labels');
    const on = b.classList.toggle('on');
    b.setAttribute('aria-pressed', String(on));
    this.app.labels.setEnabled(on);
    this.app.invalidate(150);
  }

  async copyLink() {
    const url = this.app.shareLink();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      const t = el('textarea');
      t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      t.remove();
    }
    this.toast(ok ? '链接已复制，可直接分享到此建筑' : url);
  }

  toast(msg, ms = 2200) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  setWalkUI(on) {
    const b = $('#btn-walk');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    $('#hint-walk').hidden = !on;
    $('#hint-orbit').hidden = on;
    $('#hint').classList.toggle('gone', !on && this.hintDismissed);
    document.body.classList.toggle('walking', on);
    document.body.classList.remove('asking');
    if (on) { this.showWalk('mouse', this.app.walk.held); this.toast(COARSE ? '漫游：左侧推着走，右侧环顾，双击右侧跳' : '漫游：鼠标环顾，W A S D 移动，Esc 松开鼠标', 3200); }
  }

  /** A walk begun with a click has the mouse at once; begun any other way, with the first click on the picture. */
  takeMouse() { if (!COARSE && this.app.walk.enabled) this.app.walk.hold(); }

  /** News from the walker: the picture holds the mouse or has let go of it, the left thumb pushes the stick, somebody asks what they are looking at. */
  showWalk(what, v) {
    if (what === 'mouse') {
      const { walk } = this.app, hint = $('#hint');
      document.body.classList.toggle('aiming', !!v);
      if (!v) document.body.classList.remove('asking');
      if (!walk.enabled) return;
      $('#hint-walk').innerHTML = COARSE ? WALKING.touch : v ? WALKING.held : WALKING.free;
      hint.classList.remove('gone');
      clearTimeout(this.walkHint); // once known, it need not stand in the picture
      if (v || COARSE) this.walkHint = setTimeout(() => { if (walk.enabled && (walk.held || COARSE)) hint.classList.add('gone'); }, 9000);
    } else if (what === 'stick') {
      const s = $('#stick'); s.classList.toggle('on', !!v);
      if (v) { s.style.transform = `translate(${v.x}px, ${v.y}px)`; s.firstElementChild.style.transform = `translate(${v.u * 34}px, ${-v.v * 34}px)`; }
    } else if (what === 'ask') {
      const open = document.body.classList.contains('asking'), key = open ? null : this.app.lookedAt();
      if (!open && !key) this.toast('准星对准一栋建筑，再按 F');
      this.app.select(key);
      document.body.classList.toggle('asking', !!key);
    }
  }

  // ---------------------------------------------------------------- light & time
  buildLightPanel() {
    const L = this.app.lighting;
    const presets = $('#lp-presets');
    for (const [id, zh] of PRESETS) {
      const b = el('button', null, zh);
      b.type = 'button';
      b.dataset.id = id;
      b.addEventListener('click', () => this.tweenTime(L.presetHours(id)));
      presets.appendChild(b);
    }
    const seasons = $('#lp-seasons');
    for (const [id, zh] of SEASONS) {
      const b = el('button', null, zh);
      b.type = 'button';
      b.dataset.id = id;
      b.addEventListener('click', () => { this.stopTime(); L.setSeason(id); });
      seasons.appendChild(b);
    }
    const range = $('#lp-range');
    range.addEventListener('input', () => { this.stopTime(); L.setTime(parseFloat(range.value)); });
    range.addEventListener('pointerdown', () => { this.dragging = true; });
    range.addEventListener('pointerup', () => { this.dragging = false; });
    $('#lp-play').addEventListener('click', () => (this.timeAnim?.mode === 'play' ? this.stopTime() : this.playTime()));
    $('#lp-now').addEventListener('click', () => { this.stopTime(); L.setNow(); this.toast(`已切换到校园当地时间 ${formatClock(L.hours)}`); });
    $('#lp-close').addEventListener('click', () => this.closeLight());
    $('#lp-shadows').addEventListener('change', (e) => this.app.setShadows(e.target.checked));
    new ResizeObserver(() => this.layoutLight()).observe($('#lightpanel'));
    this.syncLight();
  }

  toggleLight(force) {
    const p = $('#lightpanel');
    const open = force ?? p.getAttribute('aria-hidden') === 'true';
    p.setAttribute('aria-hidden', String(!open));
    $('#btn-light').setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('light-open', open);
    if (open && isMobile()) this.setSidebar(false);
    this.layoutLight();
  }

  closeLight() { if ($('#lightpanel').getAttribute('aria-hidden') === 'false') this.toggleLight(false); }

  layoutLight() {
    const open = $('#lightpanel').getAttribute('aria-hidden') === 'false';
    const h = open && !isMobile() ? $('#lightpanel').offsetHeight + 10 : 0;
    document.documentElement.style.setProperty('--lp-h', `${h}px`);
  }

  get lightPlaying() { return !!this.timeAnim; }

  playTime() {
    this.timeAnim = { mode: 'play' };
    $('#lp-play').setAttribute('aria-pressed', 'true');
    $('#lp-play use').setAttribute('href', '#i-pause');
    this.app.invalidate(100);
  }

  stopTime() {
    if (!this.timeAnim) return;
    this.timeAnim = null;
    $('#lp-play').setAttribute('aria-pressed', 'false');
    $('#lp-play use').setAttribute('href', '#i-play');
  }

  /** Animate the clock to `h` along the shorter way round the dial. */
  tweenTime(h) {
    const L = this.app.lighting;
    if (h == null) return;
    let d = ((h - L.hours) % 24 + 36) % 24 - 12;
    if (Math.abs(d) < 0.01) return;
    this.stopTime();
    this.timeAnim = { mode: 'tween', from: L.hours, d, t: 0, dur: Math.min(1.6, 0.55 + Math.abs(d) * 0.09) };
    this.app.invalidate(100);
  }

  /** Called by the frame loop while the clock is animating. */
  advanceTime(dt) {
    const a = this.timeAnim, L = this.app.lighting;
    if (!a) return;
    if (a.mode === 'play') { L.setTime(L.hours + dt * 1.1); return; }
    a.t = Math.min(1, a.t + dt / a.dur);
    const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2;
    L.setTime(a.from + a.d * e);
    if (a.t >= 1) this.timeAnim = null;
  }

  shiftTime(dh) { this.stopTime(); this.app.lighting.setTime(this.app.lighting.hours + dh); }

  syncLight() {
    const L = this.app.lighting;
    if (!L) return;
    const { phase, altDeg, dir } = L.describe();
    const doy = L.doy;
    $('#lp-time').textContent = formatClock(L.hours);
    $('#btn-light-label').textContent = formatClock(L.hours);
    $('#btn-light-ic use').setAttribute('href', altDeg < -3 ? '#i-moon' : '#i-sun');
    $('#lp-phase').textContent = phase;
    const season = Object.entries(SEASON_DATES).find(([, [m, d]]) => L.date.m === m && L.date.d === d)?.[0];
    const t = new Date();
    const isToday = L.date.y === t.getFullYear() && L.date.m === t.getMonth() && L.date.d === t.getDate();
    const seasonZh = season ? SEASONS.find((s) => s[0] === season)[1] : '';
    $('#lp-date').textContent = `${L.date.m + 1} 月 ${L.date.d} 日${seasonZh ? ` · ${seasonZh}` : ''}${isToday ? ' · 今天' : ''} · 北京时间`;
    for (const b of $('#lp-seasons').children) b.classList.toggle('on', b.dataset.id === season || (b.dataset.id === 'today' && isToday && !season));
    for (const b of $('#lp-presets').children) b.classList.toggle('on', Math.abs((L.presetHours(b.dataset.id) ?? -9) - L.hours) < 0.08);
    if (!this.dragging) $('#lp-range').value = String(L.hours);
    const rise = sunCrossing(doy, -0.833, true), set = sunCrossing(doy, -0.833, false);
    $('#lp-readout').innerHTML = altDeg > -0.833
      ? `太阳高度 <b>${altDeg.toFixed(0)}°</b> · 方位 ${dir}<br>日出 ${rise ? formatClock(rise) : '—'} · 日落 ${set ? formatClock(set) : '—'}`
      : `太阳在地平线下<br>日出 ${rise ? formatClock(rise) : '—'} · 日落 ${set ? formatClock(set) : '—'}`;
    if (this.daybarDoy !== doy) { this.daybarDoy = doy; $('#lp-daybar').style.background = this.dayGradient(doy); }
    document.body.classList.toggle('is-night', L.daylight < 0.35);
  }

  dayGradient(doy) {
    const keys = [[-18, [22, 32, 58]], [-6, [58, 63, 107]], [-1, [217, 138, 110]], [5, [243, 194, 126]], [16, [169, 208, 240]], [45, [128, 186, 236]]];
    const color = (alt) => {
      let i = 0;
      while (i < keys.length - 2 && alt > keys[i + 1][0]) i++;
      const [a0, c0] = keys[i], [a1, c1] = keys[i + 1];
      const t = smoothstep(a0, a1, alt);
      return `rgb(${c0.map((v, k) => Math.round(v + (c1[k] - v) * t)).join(',')})`;
    };
    const stops = [];
    for (let h = 0; h <= 24; h += 0.5) stops.push(`${color(solarPosition(doy, h).alt * 180 / Math.PI)} ${((h / 24) * 100).toFixed(1)}%`);
    return `linear-gradient(90deg, ${stops.join(', ')})`;
  }

  // ---------------------------------------------------------------- keyboard
  bindKeys() {
    window.addEventListener('keydown', (e) => {
      const app = this.app;
      const typing = e.target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable);
      if (e.key === 'Escape') {
        if (!$('#about').hidden) { this.closeAbout(); return; }
        if (typing) return;
        if ($('#lightpanel').getAttribute('aria-hidden') === 'false') { this.closeLight(); return; }
        if (app.walk.enabled) { if (!app.walk.escape()) app.toggleWalk(false); return; } // the first Esc lets go of the mouse
        app.select(null);
        return;
      }
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this.focusSearch(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || !$('#about').hidden) return;
      const k = e.key;
      if (app.walk.enabled && /^[rtn]$/i.test(k)) return; // these leave the walk: too easily hit beside WASD
      if (k === '/') { e.preventDefault(); app.walk.release(); this.focusSearch(); }
      else if (k === 'r' || k === 'R') app.resetView();
      else if (k === 't' || k === 'T') app.topView();
      else if (k === 'n' || k === 'N') app.faceNorth();
      else if (k === 'l' || k === 'L') this.toggleLabels();
      else if (k === '+' || k === '=') app.zoomBy(0.6);
      else if (k === '-' || k === '_') app.zoomBy(1.65);
      else if (k === '[') this.shiftTime(-0.5);
      else if (k === ']') this.shiftTime(0.5);
    });
  }

  focusSearch() {
    this.setSidebar(true);
    const s = $('#search');
    s.focus();
    s.select();
  }

  // ---------------------------------------------------------------- hint, tooltip, compass, scale
  initHint() {
    $('#hint-orbit').innerHTML = COARSE
      ? '单指拖动 旋转<i></i>双指 缩放与平移<i></i>轻点 查看建筑'
      : '<kbd>左键</kbd>旋转<i></i><kbd>右键</kbd>平移<i></i><kbd>滚轮</kbd>缩放<i></i>单击 查看<i></i>双击 飞至<i></i><kbd>/</kbd>搜索';
    try { this.hintDismissed = localStorage.getItem('campus-hint') === '0'; } catch { this.hintDismissed = false; }
    $('#hint').classList.toggle('gone', this.hintDismissed);
    $('#hint-close').addEventListener('click', () => {
      if (this.app.walk.enabled) { this.app.toggleWalk(false); return; }
      this.hintDismissed = true;
      $('#hint').classList.add('gone');
      try { localStorage.setItem('campus-hint', '0'); } catch { /* private mode */ }
    });
  }

  /** After the first interaction the orbit hint fades out on its own. */
  hideHint() {
    if (this.hintTimer || this.app.walk.enabled) return;
    this.hintTimer = setTimeout(() => { if (!this.app.walk.enabled) $('#hint').classList.add('gone'); }, 9000);
  }

  showTooltip(f, x, y) {
    const t = this.tooltip;
    if (!f) { t.classList.remove('show'); this.ttKey = null; return; }
    if (this.ttKey !== f.key) {
      this.ttKey = f.key;
      const c = CATEGORIES[f.cat];
      const row = el('div', 'tt-row');
      row.style.setProperty('--c', c?.color || '#888');
      row.append(el('i'), el('span', null, f.zh));
      if (f.code && !f.zh.includes(f.code)) row.appendChild(el('em', null, f.code));
      t.replaceChildren(row, el('div', 'tt-en', f.en), el('div', 'tt-tip', '单击查看详情 · 双击飞至'));
      this.ttSize = null;
    }
    if (!this.ttSize) { t.classList.add('show'); this.ttSize = { w: t.offsetWidth, h: t.offsetHeight }; }
    const { w, h } = this.ttSize;
    let px = x + 16, py = y + 18;
    if (px + w > innerWidth - 8) px = x - w - 12;
    if (py + h > innerHeight - 8) py = y - h - 12;
    t.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0)`;
    t.classList.add('show');
  }

  setCompass(azimuth) {
    if (this.lastAz !== undefined && Math.abs(azimuth - this.lastAz) < 0.002) return;
    this.lastAz = azimuth;
    $('#compass-dial').style.transform = `rotate(${azimuth}rad)`;
  }

  setScale(metersPerPixel, visible) {
    const sb = $('#scalebar');
    if (sb.hidden === visible) sb.hidden = !visible;
    if (!visible) return;
    const nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
    let m = nice[0];
    for (const n of nice) if (n / metersPerPixel <= 110) m = n;
    const w = Math.round(m / metersPerPixel);
    if (w === this.lastScaleW && m === this.lastScaleM) return;
    this.lastScaleW = w; this.lastScaleM = m;
    $('#scalebar-bar').style.width = `${w}px`;
    $('#scalebar-text').textContent = m >= 1000 ? `${m / 1000} km` : `${m} m`;
  }

  doneLoading(stats) {
    UI.loadingProgress(1);
    setTimeout(() => {
      document.body.classList.remove('loading');
      $('#loading').classList.add('done');
      setTimeout(() => { $('#loading').hidden = true; }, 800);
    }, 180);
    $('#stats').textContent = stats;
  }
}
