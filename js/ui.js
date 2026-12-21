// DOM user interface: building list / legend, info panel, about dialog, tooltip, compass, scale bar.
import { SOURCES, CATEGORIES, FEATURES, CAMPUS_FACTS } from './data/campus-info.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class UI {
  constructor(app) {
    this.app = app;
    this.listItems = new Map();
    this.buildList();
    this.buildAbout();
    this.bindToolbar();
    this.tooltip = $('#tooltip');
  }

  // ------------------------------------------------------------------ building list / legend
  buildList() {
    const list = $('#feature-list');
    const byCat = new Map(Object.keys(CATEGORIES).map((k) => [k, []]));
    for (const f of FEATURES) if (f.list !== false && byCat.has(f.cat)) byCat.get(f.cat).push(f);
    for (const [cat, feats] of byCat) {
      if (!feats.length) continue;
      const c = CATEGORIES[cat];
      const sec = el('section', 'cat');
      sec.dataset.cat = cat;
      const head = el('button', 'cat-head');
      head.type = 'button';
      head.innerHTML = '<span class="dot"></span><span class="cat-zh"></span><span class="cat-en"></span><span class="count"></span><span class="chev">▾</span>';
      head.querySelector('.dot').style.background = c.color;
      head.querySelector('.cat-zh').textContent = c.zh;
      head.querySelector('.cat-en').textContent = c.en;
      head.querySelector('.count').textContent = feats.length;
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
        b.innerHTML = '<span class="i-zh"></span><span class="i-code"></span><span class="i-en"></span>';
        b.querySelector('.i-zh').textContent = f.zh;
        b.querySelector('.i-code').textContent = f.code || '';
        b.querySelector('.i-en').textContent = f.en;
        b.addEventListener('click', () => this.app.select(f.key, { fly: true }));
        b.addEventListener('pointerenter', () => this.app.setHover(f.key));
        b.addEventListener('pointerleave', () => this.app.setHover(null));
        li.appendChild(b);
        ul.appendChild(li);
        this.listItems.set(f.key, { li, b, text: `${f.zh} ${f.en} ${f.code || ''} ${f.key}`.toLowerCase() });
      }
      sec.appendChild(ul);
      list.appendChild(sec);
    }
    $('#search').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      for (const { li, text } of this.listItems.values()) li.hidden = q && !text.includes(q);
      for (const sec of list.querySelectorAll('section.cat')) {
        const any = [...sec.querySelectorAll('li')].some((li) => !li.hidden);
        sec.hidden = !any;
        if (q) sec.classList.remove('collapsed');
      }
    });
    $('#sidebar-toggle').addEventListener('click', () => document.body.classList.toggle('sidebar-collapsed'));
  }

  markSelected(key) {
    for (const [k, { b }] of this.listItems) b.classList.toggle('active', k === key);
    const it = this.listItems.get(key);
    if (it) it.b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ------------------------------------------------------------------ info panel
  showInfo(f) {
    const p = $('#info');
    if (!f) { p.hidden = true; return; }
    const c = CATEGORIES[f.cat];
    $('#info-cat').textContent = `${c.zh} · ${c.en}`;
    $('#info-cat').style.setProperty('--c', c.color);
    $('#info-title').textContent = f.zh;
    $('#info-en').textContent = f.en;
    const code = $('#info-code');
    code.textContent = f.code ? `编号 ${f.code}` : '';
    code.hidden = !f.code;
    $('#info-desc').textContent = f.desc || '';
    const facts = $('#info-facts');
    facts.replaceChildren();
    for (const t of f.facts || []) facts.appendChild(el('li', null, t));
    facts.hidden = !(f.facts && f.facts.length);
    $('#info-approx').textContent = f.approx || '';
    const src = $('#info-sources');
    src.replaceChildren();
    for (const k of f.src || []) {
      const s = SOURCES[k];
      if (!s) continue;
      const li = el('li');
      const a = el('a', null, s.title);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.appendChild(a);
      src.appendChild(li);
    }
    p.hidden = false;
    p.scrollTop = 0;
  }

  // ------------------------------------------------------------------ about dialog
  buildAbout() {
    const facts = $('#about-facts');
    for (const [k, v] of CAMPUS_FACTS) {
      const tr = el('tr');
      tr.appendChild(el('th', null, k));
      tr.appendChild(el('td', null, v));
      facts.appendChild(tr);
    }
    const src = $('#about-sources');
    for (const s of Object.values(SOURCES)) {
      const li = el('li');
      const a = el('a', null, s.title);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.appendChild(a);
      li.appendChild(el('div', 'src-note', s.note));
      src.appendChild(li);
    }
    const dlg = $('#about');
    $('#btn-about').addEventListener('click', () => this.openAbout());
    $('#about-close').addEventListener('click', () => { dlg.hidden = true; });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.hidden = true; });
    $('#note-link').addEventListener('click', (e) => { e.preventDefault(); this.openAbout(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) dlg.hidden = true; });
  }

  openAbout() { $('#about').hidden = false; $('#about .modal-body').scrollTop = 0; }

  // ------------------------------------------------------------------ toolbar
  bindToolbar() {
    $('#btn-reset').addEventListener('click', () => this.app.resetView());
    $('#btn-top').addEventListener('click', () => this.app.topView());
    $('#btn-walk').addEventListener('click', () => this.app.toggleWalk());
    $('#btn-labels').addEventListener('click', (e) => {
      const on = e.currentTarget.classList.toggle('on');
      e.currentTarget.setAttribute('aria-pressed', String(on));
      this.app.labels.setEnabled(on);
    });
    $('#btn-trees').addEventListener('click', (e) => {
      const on = e.currentTarget.classList.toggle('on');
      e.currentTarget.setAttribute('aria-pressed', String(on));
      this.app.builder.groups.trees.visible = on;
    });
    $('#info-close').addEventListener('click', () => this.app.select(null));
    $('#info-fly').addEventListener('click', () => { if (this.app.selected) this.app.flyTo(this.app.selected); });
    $('#compass').addEventListener('click', () => this.app.faceNorth());
  }

  setWalkUI(on) {
    $('#btn-walk').classList.toggle('on', on);
    $('#btn-walk').setAttribute('aria-pressed', String(on));
    $('#walk-hint').hidden = !on;
    $('#help').hidden = on;
    document.body.classList.toggle('walking', on);
  }

  // ------------------------------------------------------------------ tooltip / compass / scale
  showTooltip(f, x, y) {
    const t = this.tooltip;
    if (!f) { t.hidden = true; return; }
    t.replaceChildren(el('strong', null, f.zh), el('span', null, f.en));
    t.style.left = `${x + 14}px`;
    t.style.top = `${y + 14}px`;
    t.hidden = false;
  }

  setCompass(azimuth) { $('#compass-needle').style.transform = `rotate(${azimuth}rad)`; }

  setScale(metersPerPixel, visible) {
    const sb = $('#scalebar');
    sb.hidden = !visible;
    if (!visible) return;
    const nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
    let m = nice[0];
    for (const n of nice) if (n / metersPerPixel <= 130) m = n;
    $('#scalebar-bar').style.width = `${Math.round(m / metersPerPixel)}px`;
    $('#scalebar-text').textContent = m >= 1000 ? `${m / 1000} km` : `${m} m`;
  }

  doneLoading(stats) {
    $('#loading').classList.add('done');
    setTimeout(() => { $('#loading').hidden = true; }, 600);
    $('#stats').textContent = stats;
  }
}
