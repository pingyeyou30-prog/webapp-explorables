'use strict';
/* domwin.js: the floating browser window. It is a small working copy of the 授業ログ page:
   - you can type and press its buttons (that starts a "live" journey on the map, see live.js)
   - you can switch CSS / HTML patterns, and the window changes for real
   - tabs show the page, the DOM tree (changed lines are marked) and the design patterns */

const LOGS0 = [{ d: '12/03', n: '発表が楽しい', u: 'mika@school.example' }, { d: '12/10', n: 'グラフが難しい', u: 'ken@school.example' }, { d: '12/17', n: '分数が分かった', u: 'mika@school.example' }];

const UI_OPTS = {
  theme: [['blue', '青'], ['green', '緑'], ['sunset', '夕焼け'], ['dark', 'ダーク']],
  layout: [['list', '縦に並べる'], ['row', '横に並べる'], ['grid', '2列グリッド']],
  shape: [['sharp', 'シャープ'], ['soft', 'やわらか'], ['round', 'ふっくら']],
  structure: [['ul', 'リスト（ul / li）'], ['table', '表（table）'], ['cards', 'カード（div）']],
};
const UI_LABEL = { theme: '色（CSS）', layout: '配置（CSS）', shape: '角丸と余白（CSS）', structure: 'HTML の構造' };
const UI_NOTE = {
  theme: ['CSS：色を入れ替えた', '`.theme-…` の色の値を変えただけです。HTML の構造（タグ）は変わっていません。DOM タブでは、`<body>` の class だけが変わります。'],
  layout: ['CSS：配置を変えた', '`display: flex` や `grid` の指定で、同じ HTML の並び方だけを変えました。タグは1つも増減していません。'],
  shape: ['CSS：角丸と余白を変えた', '`border-radius` と `padding`（ボックスモデル）の値を変えました。HTML は同じです。'],
  structure: ['HTML：構造を変えた', 'タグそのもの（ul / li → table → div）を入れ替えました。DOM の木が変わります。CSS の色や配置は、そのまま引き継がれます。'],
};
function uiState() {
  const st = WX.state;
  if (!st.ui) st.ui = { theme: 'blue', layout: 'list', shape: 'soft', structure: 'ul' };
  return st.ui;
}

/* a pretend server: the sheet's rows and the cache */
const Sim = {
  logs: LOGS0.map((x) => ({ ...x })), cache: null,
  reset() { this.logs = LOGS0.map((x) => ({ ...x })); this.cache = null; },
};

/* chip groups that change the window's page (used in the window, and inside the explanation panel) */
function uiPicker(groups) {
  const u = uiState();
  const sync = () => document.querySelectorAll('.uipick [data-g]').forEach((b) => b.setAttribute('aria-pressed', String(uiState()[b.dataset.g] === b.dataset.v)));
  return h('div', { class: 'uipick' }, groups.map((g) => h('div', { class: 'uirow' }, h('span', { class: 'uil', text: UI_LABEL[g] }),
    h('div', { class: 'uic' }, UI_OPTS[g].map(([v, t]) => h('button', { class: 'chip', type: 'button', 'data-g': g, 'data-v': v, 'aria-pressed': u[g] === v, text: t,
      onclick: () => { uiState()[g] = v; sync(); DomWin.applyUi(g); } }))))));
}
DEMOS.uihtml = () => h('div', {}, h('p', { class: 'stepnote', text: '選ぶと、右上の小窓の画面が実際に変わります。小窓の「DOM」タブで、タグの変化を見られます。' }), uiPicker(['structure']));
DEMOS.uicss = () => h('div', {}, h('p', { class: 'stepnote', text: '選ぶと、右上の小窓の画面が実際に変わります。HTML は変えずに、CSS だけが切り替わります。' }), uiPicker(['theme', 'shape']));
DEMOS.uilayout = () => h('div', {}, h('p', { class: 'stepnote', text: '選ぶと、右上の小窓のリストの並び方が実際に変わります。' }), uiPicker(['layout']));

const DomWin = {
  el: null, wrap: null, ui: 'idle', prev: [], timer: 0, liveMode: false, liveOp: 'read', cur: null,
  form: { date: '12/24', note: '今日の感想' },
  client: { list: [], status: '', err: '' },

  cfg() {
    const st = WX.state;
    if (!st.domwin) st.domwin = { x: null, y: null, s: 0.9, tab: 'view', min: false };
    return st.domwin;
  },

  /* ---------- what the page looks like at each moment ---------- */
  model(ui) {
    const st = WX.state, live = this.liveMode;
    const w = live ? this.liveOp === 'write' : st.op === 'write';
    const form = live ? { ...this.form } : { date: '12/24', note: st.input === 'bad' ? '' : '今日の感想' };
    const m = { list: (live ? this.client.list : (w ? LOGS0 : [])).slice(), status: live ? this.client.status : (w ? '' : 'まだ一覧を読み込んでいません'), err: live ? this.client.err : '', dis: [false, false], form, hot: -1, added: false, wait: false };
    const b = w ? 1 : 0, src = live ? Sim.logs : LOGS0;
    if (ui === 'click') { m.err = ''; m.status = 'click イベントが起きて、JavaScript が動き始めた'; m.hot = b; }
    else if (ui === 'wait') { m.err = ''; m.status = 'サーバーの返事を待っています…'; m.dis[b] = true; m.hot = b; m.wait = true; }
    else if (ui === 'ok-list') { m.err = ''; m.list = src.slice(); m.status = `一覧を更新しました（${src.length}件）`; }
    else if (ui === 'ok-added') { m.err = ''; m.list = live ? Sim.logs.slice() : [{ d: '12/24', n: '今日の感想' }].concat(LOGS0); m.status = '保存しました'; m.added = true; m.form = { date: form.date, note: '' }; }
    else if (ui === 'err-403') { m.err = (live ? st.liveWho : st.who) === 'outsider' ? 'アクセスが拒否されました（組織の外のアカウントです）' : '登録メンバーではありません'; m.status = ''; }
    else if (ui === 'err-400') { m.err = '感想を入力してください'; m.status = ''; }
    return m;
  },

  treeLines(m, u) {
    const L = [`<body class="theme-${u.theme} layout-${u.layout} shape-${u.shape}">`, '  <h1>授業ログ</h1>'];
    if (m.err) L.push(`  <p id="error" class="error">${m.err}</p>`);
    if (u.structure === 'ul') {
      L.push('  <ul id="list">'); if (!m.list.length) L.push('    <!-- まだ空 -->');
      m.list.forEach((x) => L.push(`    <li>${x.d} ${x.n}</li>`)); L.push('  </ul>');
    } else if (u.structure === 'table') {
      L.push('  <table id="list">'); if (!m.list.length) L.push('    <!-- まだ空 -->');
      m.list.forEach((x) => L.push(`    <tr><td>${x.d}</td><td>${x.n}</td></tr>`)); L.push('  </table>');
    } else {
      L.push('  <div id="list">'); if (!m.list.length) L.push('    <!-- まだ空 -->');
      m.list.forEach((x) => L.push(`    <div class="card"><b>${x.d}</b><p>${x.n}</p></div>`)); L.push('  </div>');
    }
    if (m.status) L.push(`  <p id="status">${m.status}</p>`);
    L.push(`  <input id="date" value="${m.form.date}">`);
    L.push(`  <textarea id="note">${m.form.note}</textarea>`);
    L.push(`  <span id="count">${m.form.note.length} / 200</span>`);
    L.push(`  <button id="refresh"${m.dis[0] ? ' disabled' : ''}>一覧を更新</button>`);
    L.push(`  <button id="save"${m.dis[1] || m.form.note.length > 200 ? ' disabled' : ''}>保存</button>`);
    L.push('</body>');
    return L;
  },

  cssSnippet(u) {
    const th = { blue: ['#1f5fd6', '#dbe8ff'], green: ['#0b7d61', '#d9f2e8'], sunset: ['#d4500a', '#ffe1c7'], dark: ['#ff8a4a', '#243545'] }[u.theme];
    const sh = { sharp: ['0', '2px 8px'], soft: ['8px', '3px 10px'], round: ['16px', '6px 14px'] }[u.shape];
    const lay = { list: 'display: grid;', row: 'display: flex;\n  flex-wrap: wrap;', grid: 'display: grid;\n  grid-template-columns: 1fr 1fr;' }[u.layout];
    return `.theme-${u.theme} {\n  --accent: ${th[0]};\n  --item-bg: ${th[1]};\n}\n#list {\n  ${lay}\n  gap: 6px;\n}\n.shape-${u.shape} .item {\n  border-radius: ${sh[0]};\n  padding: ${sh[1]};\n}`;
  },

  /* ---------- build ---------- */
  mount(wrap) {
    this.wrap = wrap;
    const c = this.cfg();
    if (!WX.state.liveWho) WX.state.liveWho = 'member';
    this.title = h('b', { text: 'ブラウザの画面' });
    this.badge = h('span', { class: 'dw-mode' });
    this.tabs = h('div', { class: 'seg sm dw-tabs', role: 'group', 'aria-label': '表示の切り替え' },
      [['view', '画面'], ['tree', 'DOM'], ['net', '通信'], ['design', 'デザイン']].map(([k, t]) => h('button', { type: 'button', 'data-k': k, text: t, onclick: () => { c.tab = k; this.draw(); } })));
    this.dot = h('i', { class: 'dw-dot', hidden: true, title: 'DOM が更新された' });
    const btn = (t, label, fn) => h('button', { class: 'dw-b', type: 'button', 'aria-label': label, title: label, text: t, onclick: fn });
    this.minBtn = btn('▾', '小さくたたむ／開く', () => { c.min = !c.min; this.draw(); this.clamp(); });
    this.head = h('div', { class: 'dw-head' }, this.title, this.badge, this.dot,
      h('span', { class: 'dw-btns' }, btn('−', '縮小', () => { c.s = Math.max(0.6, +(c.s - 0.2).toFixed(2)); this.draw(); this.clamp(); }), btn('＋', '拡大', () => { c.s = Math.min(1.8, +(c.s + 0.2).toFixed(2)); this.draw(); this.clamp(); }), this.minBtn));
    this.tabbar = h('div', { class: 'dw-tabbar' }, this.tabs);
    this.body = h('div', { class: 'dw-body' });
    this.foot = h('div', { class: 'dw-foot' });
    this.el = h('div', { class: 'domwin', role: 'region', 'aria-label': 'ブラウザの画面（DOM）の小窓。操作できます' }, this.head, this.tabbar, this.body, this.foot);
    wrap.append(this.el);
    this.dragSetup();
    this.draw();
    this.place();
    if (this.ro) this.ro.disconnect();
    this.ro = new ResizeObserver(() => this.clamp());
    this.ro.observe(wrap);
    WX.addStageCleanup(() => this.ro && this.ro.disconnect());
  },

  place() {
    const c = this.cfg();
    if (c.x == null) { this.el.style.right = '12px'; this.el.style.top = '12px'; this.el.style.left = 'auto'; }
    else { this.el.style.left = c.x + 'px'; this.el.style.top = c.y + 'px'; this.el.style.right = 'auto'; }
  },
  clamp() {
    const c = this.cfg();
    if (c.x == null || !this.wrap) return;
    const W = this.wrap.clientWidth, H = this.wrap.clientHeight, w = this.el.offsetWidth, hh = this.el.offsetHeight;
    c.x = Math.max(4, Math.min(W - w - 4, c.x)); c.y = Math.max(4, Math.min(H - hh - 4, c.y));
    this.place();
  },
  dragSetup() {
    let d = null;
    this.head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = this.el.getBoundingClientRect(), wr = this.wrap.getBoundingClientRect();
      d = { dx: e.clientX - r.left, dy: e.clientY - r.top, wx: wr.left, wy: wr.top, id: e.pointerId };
      this.head.setPointerCapture(e.pointerId); this.el.classList.add('dragging'); e.preventDefault();
    });
    this.head.addEventListener('pointermove', (e) => {
      if (!d) return;
      const c = this.cfg();
      c.x = e.clientX - d.wx - d.dx; c.y = e.clientY - d.wy - d.dy; this.clamp(); this.place();
    });
    const end = () => { d = null; this.el.classList.remove('dragging'); };
    this.head.addEventListener('pointerup', end); this.head.addEventListener('pointercancel', end);
    this.head.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; const c = this.cfg(); c.min = !c.min; this.draw(); this.clamp(); });
  },

  /* ---------- driven from outside ---------- */
  /* from the guided tour: a fixed sample of each moment */
  setPhase(ui, live) {
    this.ui = ui || 'idle';
    if (!live) this.liveMode = false;
    if (this.liveMode && /^(ok|err)/.test(this.ui)) {
      const m = this.model(this.ui);
      this.client = { list: m.list, status: m.status, err: m.err };
      if (this.ui === 'ok-added') this.form.note = '';
    }
    this.draw(true);
  },
  /* the first time the visitor touches the page, switch from "sample" to "live" */
  touch() {
    if (this.liveMode) return;
    const m = this.cur || this.model('idle');
    this.liveMode = true; this.liveOp = 'read';
    this.form = { ...m.form };
    this.client = { list: m.list.slice(), status: m.list.length ? '' : '「一覧を更新」を押してください', err: '' };
  },
  beginLive(op) { this.touch(); this.liveOp = op; this.client.err = ''; this.client.status = ''; },
  reset() { Sim.reset(); this.liveMode = true; this.liveOp = 'read'; this.form = { date: '12/24', note: '今日の感想' }; this.client = { list: [], status: '「一覧を更新」を押してください', err: '' }; this.ui = 'idle'; this.prev = []; this.draw(); },

  applyUi(group) {
    this.draw(true);
    if (group && App.view === 'overview') Live.uiChanged(group);
  },

  /* ---------- draw ---------- */
  draw(fromPhase) {
    if (!this.el) return;
    const c = this.cfg(), u = uiState(), m = this.cur = this.model(this.ui), lines = this.treeLines(m, u);
    const changed = lines.filter((l) => !this.prev.includes(l));
    this.el.classList.toggle('min', !!c.min);
    this.body.dataset.tab = c.tab;
    this.body.style.background = c.tab === 'view' ? { blue: '#fff', green: '#fbfffd', sunset: '#fff8ef', dark: '#16202b' }[u.theme] : '';
    this.tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === c.tab));
    this.minBtn.textContent = c.min ? '▸' : '▾';
    this.badge.textContent = this.liveMode ? '操作中' : '見本';
    this.badge.className = 'dw-mode ' + (this.liveMode ? 'live' : '');
    this.badge.title = this.liveMode ? 'あなたの操作が、そのまま地図に反映されます' : 'ガイドが見せている見本の画面です。ボタンや入力欄を触ると、操作中に切り替わります';
    if (fromPhase && this.prev.length && changed.length) {
      this.dot.hidden = c.tab === 'tree'; clearTimeout(this.timer);
      if (c.tab !== 'tree') this.timer = setTimeout(() => { this.dot.hidden = true; }, 2500);
    }
    if (c.tab === 'tree') this.dot.hidden = true;

    let content;
    if (c.tab === 'view') content = this.pageEl(m, u);
    else if (c.tab === 'tree') content = h('div', { class: 'tree' }, ...lines.map((l) => h('div', { class: 'tl' + (this.prev.length && changed.includes(l) ? ' chg' : '') }, h('code', { html: highlightTag(l) }))));
    else if (c.tab === 'net') content = netView(this);
    else content = h('div', { class: 'design' }, h('p', { class: 'dw-note', text: '選ぶと、画面が実際に変わります。' }), uiPicker(['theme', 'layout', 'shape', 'structure']), codeBlock(this.cssSnippet(u), 'いまの CSS（抜粋）'));
    this.body.replaceChildren(h('div', { class: 'dw-inner', style: { zoom: c.s } }, content));
    this.prev = lines;

    const whoSel = selectEl([['member', '登録メンバー'], ['insider', '未登録の人'], ['outsider', 'ドメイン外の人']], WX.state.liveWho, (v) => { WX.state.liveWho = v; });
    this.foot.replaceChildren(
      h('label', { class: 'dw-f' }, h('span', { text: 'あなたは' }), whoSel),
      h('span', { class: 'dw-chip' + (Sim.cache ? ' on' : ''), title: '一覧を読むと、キャッシュに入ります。保存すると、捨てられます', text: 'キャッシュ：' + (Sim.cache ? 'あり' : 'なし') }),
      h('button', { class: 'dw-reset', type: 'button', text: '最初に戻す', onclick: () => this.reset() }));
  },

  /* the page, with real inputs and buttons */
  pageEl(m, u) {
    const items = m.list;
    let list;
    if (!items.length) list = h('ul', { class: 'plist' }, h('li', { class: 'pitem empty', text: '（まだ空）' }));
    else if (u.structure === 'ul') list = h('ul', { class: 'plist' }, items.map((x, i) => h('li', { class: 'pitem' + (m.added && i === 0 ? ' new' : '') }, h('b', { text: x.d + ' ' }), x.n)));
    else if (u.structure === 'table') list = h('table', { class: 'plist' }, h('tbody', {}, items.map((x, i) => h('tr', { class: 'pitem' + (m.added && i === 0 ? ' new' : '') }, h('td', { text: x.d }), h('td', { text: x.n })))));
    else list = h('div', { class: 'plist' }, items.map((x, i) => h('div', { class: 'pitem pcard' + (m.added && i === 0 ? ' new' : '') }, h('b', { text: x.d }), h('span', { text: x.n }))));

    const date = h('input', { class: 'pg-in', type: 'text', value: m.form.date, 'aria-label': '授業の日付', size: 6 });
    const note = h('textarea', { class: 'pg-in wide', rows: 2, 'aria-label': '感想', placeholder: '感想を入力' });
    note.value = m.form.note;
    const count = h('span', { class: 'pg-count', text: `${m.form.note.length} / 200` });
    const refresh = h('button', { class: 'pg-btn' + (m.hot === 0 ? ' hot' : ''), type: 'button', disabled: m.dis[0] ? true : null, text: '一覧を更新', onclick: () => { this.touch(); Live.run('read'); } });
    const save = h('button', { class: 'pg-btn' + (m.hot === 1 ? ' hot' : ''), type: 'button', disabled: m.dis[1] || m.form.note.length > 200 ? true : null, text: '保存', onclick: () => { this.touch(); Live.run('write'); } });
    const onType = () => {
      this.touch(); this.form = { date: date.value, note: note.value };
      count.textContent = `${note.value.length} / 200`; count.classList.toggle('over', note.value.length > 200);
      if (!m.dis[1]) save.disabled = note.value.length > 200;
      Live.local();
    };
    date.addEventListener('input', onType); note.addEventListener('input', onType);
    return h('div', { class: `page theme-${u.theme} layout-${u.layout} shape-${u.shape}` },
      h('h1', { text: '授業ログ' }),
      m.err ? h('p', { class: 'pg-err', role: 'alert', text: m.err }) : null,
      list,
      m.status ? h('p', { class: 'pg-st' + (m.wait ? ' wait' : ''), text: m.status }) : null,
      h('div', { class: 'pg-form' }, date, note), count,
      h('div', { class: 'pg-row' }, refresh, save));
  },
};

/* tiny tag highlighter for the DOM tree (one pass, so earlier replacements are never re-matched) */
function highlightTag(line) {
  return esc(line).replace(/(&lt;\/?)([a-z0-9]+)|\s([a-z]+)=("[^"]*")|(&lt;!--.*--&gt;)/g, (m, lt, tag, at, av, cm) => {
    if (tag) return `${lt}<span class="tg">${tag}</span>`;
    if (at) return ` <span class="at">${at}</span>=<span class="av">${av}</span>`;
    return `<span class="tc">${cm}</span>`;
  });
}
