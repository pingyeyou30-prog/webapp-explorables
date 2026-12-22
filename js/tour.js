'use strict';
/* tour.js: the guided path (like a Prezi path). One flat list of slides; each slide moves the camera and says what to look at. */

const PARTS = ['全体を見る', '5つの部屋', 'リクエストの旅', '条件を変える', 'もっと深く'];
const ZONE_ORDER = ['browser', 'access', 'server', 'temp', 'store'];
const ZONE_SLIDES = {
  browser: { title: 'ブラウザ：利用者が見る画面', text: '授業ログの一覧や入力欄が表示される場所です。HTML が骨組み、CSS が見た目、JavaScript が動きを担当します。' },
  access: { title: 'アクセス制御：入口の関所', text: 'サーバーに入る前に、「どの組織の人か」（ドメイン）と「誰か」（認証）を確かめます。授業ログでは、school.example のアカウントだけが通れます。' },
  server: { title: 'サーバー：依頼を処理する', text: '依頼を受けて、名簿の確認や入力チェックをし、結果を返します。授業ログでは、スプレッドシートに同居した GAS がこの役目を担います。' },
  temp: { title: '一時保管：しばらく覚えておく', text: '変数は実行中だけ、キャッシュは数分から6時間、プロパティは設定として残ります。授業ログでは、一覧をためておき、名簿を置いています。' },
  store: { title: '永続保管：記録を残す', text: '授業の記録そのものを、消えないように置く場所です。GAS では、スプレッドシートが手軽な保管庫になります。' },
};

function makeSlides(st) {
  const S = [];
  S.push({ part: 0, title: 'まず、地図の全体を眺めましょう', cam: 'full', lod: 0,
    text: 'Web アプリは、役割の違う5つの部屋でできています。いまは部屋の名前と役割だけを出しています。次へ進むと、1部屋ずつ拡大して見ていきます。' });
  ZONE_ORDER.forEach((z, i) => S.push({ part: 1, sub: `${i + 1} / 5`, title: ZONE_SLIDES[z].title, text: ZONE_SLIDES[z].text, cam: 'zone:' + z, lod: 1, lab: z,
    hint: z === 'browser' ? '白い部品をクリックで解説、地図下の「実験室を開く」で操作できる実験室へ進めます。' : z === 'access' ? '注意：ブラウザに届いたものは、答えや個人情報も含めて、開発者ツールで読めます。この部屋の実験室で体験できます。' : null }));
  const steps = buildSteps(st);
  steps.forEach((x, i) => { x.ui = i === 0 ? 'click' : x.dom ? (x.dom === 'added' ? 'ok-added' : 'ok-list') : x.end ? (x.label === '400' ? 'err-400' : 'err-403') : 'wait'; });
  S.push({ part: 2, journeyIntro: true, title: st.op === 'write' ? 'リクエストの旅：感想を保存するとき' : 'リクエストの旅：一覧を更新するとき', cam: 'full', lod: 'j',
    text: `ここから、${st.op === 'write' ? '「保存」' : '「一覧を更新」'}を押してから画面が変わるまでを追います。オレンジ色の点が「依頼（リクエスト）」です。点の動きに合わせて、地図が自動でズームします。` });
  steps.forEach((step, i) => S.push({ part: 2, sub: `${i + 1} / ${steps.length}`, title: step.title, text: step.text, cs: step.cs, step, lod: 'j', end: step.end }));
  S.push({ part: 3, tray: true, title: '条件を変えて、道筋の違いを見る', cam: 'full', lod: 'j',
    text: '下の条件を変えてから「旅をやり直す」を押すと、道筋が変わります。おすすめの順番です。',
    extra: () => h('ol', { class: 'tryit' },
      h('li', { html: inline('**アクセスする人** →「同じドメインの未登録の人」：入口は通れるのに、名簿で止まる') }),
      h('li', { html: inline('**アクセスする人** →「ドメイン外の人」：入口で止まる') }),
      h('li', { html: inline('**操作** →「感想を保存する」：書き込みの旅になる') }),
      h('li', { html: inline('**サーバーの方式** →「外部サーバー」：部品の名前が変わる') })) });
  S.push({ part: 4, menu: true, title: 'もっと深く知りたいところへ', cam: 'full', lod: 0,
    text: '気になる部屋の実験室を開くか、地図を自由に探索してください。部屋をクリックするとズームインし、部品をクリックすると解説が開きます。' });
  return S;
}

const Tour = {
  slides: [], idx: 0, on: true, auto: false, timer: 0, el: null,

  /* ---------- guide DOM ---------- */
  mount() {
    const st = WX.state;
    this.partsEl = h('ol', { class: 'parts', 'aria-label': 'ガイドの進み具合' });
    this.metaEl = h('div', { class: 'gmeta' });
    this.titleEl = h('h2');
    this.textEl = h('div', { class: 'gtext' });
    this.chipsEl = h('div', { class: 'chips' });
    this.actEl = h('div', { class: 'gact' });
    this.trayEl = h('div', { class: 'tray', hidden: true });
    this.bPrev = h('button', { class: 'btn', type: 'button', text: '← 前へ', title: '1つ前に戻る（← キーでも可）', onclick: () => this.prev() });
    this.bNext = h('button', { class: 'btn primary', type: 'button', text: '次へ →', title: '次に進む（→ キーでも可）', onclick: () => this.next() });
    this.bAuto = h('button', { class: 'btn sm', type: 'button', text: '自動で進める', title: '一定の間隔で、自動的に次へ進みます', onclick: () => (this.auto ? this.stop() : this.play()) });
    this.bHide = h('button', { class: 'btn sm', type: 'button', text: 'ガイドを隠して自由に探索', onclick: () => this.setOn(false) });
    this.full = h('section', { class: 'guide', 'aria-label': 'ガイド' },
      h('div', { class: 'gtop' }, this.partsEl, this.bHide),
      h('div', { class: 'gcard' },
        h('div', { class: 'gmain' }, this.metaEl, this.titleEl, this.textEl, this.chipsEl, this.actEl),
        h('div', { class: 'gnav' }, h('div', { class: 'gbtns' }, this.bPrev, this.bNext), this.bAuto, h('div', { class: 'ghint', text: '← → キーでも進めます' }))),
      this.trayEl);
    this.mini = h('div', { class: 'guide-mini', hidden: true },
      h('button', { class: 'btn sm primary', type: 'button', text: '▶ ガイドツアーに戻る', onclick: () => this.setOn(true) }),
      h('span', { class: 'muted small', text: '自由に探索中：部屋をクリックでズームイン、部品をクリックで解説' }));
    this.el = h('div', { class: 'guidewrap' }, this.full, this.mini);
    return this.el;
  },

  start(returning) {
    this.build();
    this.idx = Math.max(0, Math.min(this.slides.length - 1, WX.state.slide || 0));
    this.on = WX.state.guideOn !== false;
    this.syncOn();
    if (this.on) this.go(this.idx, returning);
    else Overview.applyHome();
  },
  build() { this.slides = makeSlides(WX.state); },
  current() { return this.slides[this.idx]; },

  /* ---------- moving ---------- */
  go(i, animate = true) {
    this.idx = Math.max(0, Math.min(this.slides.length - 1, i));
    WX.state.slide = this.idx;
    const sl = this.current();
    this.renderGuide(sl);
    Overview.apply(sl, animate);
  },
  next() { this.stop(); this.go(this.idx + 1); },
  prev() { this.stop(); this.go(this.idx - 1); },
  jumpPart(p) { this.stop(); const i = this.slides.findIndex((x) => x.part === p); if (i >= 0) this.go(i); },

  play() {
    this.auto = true; this.bAuto.textContent = '停止';
    const tick = () => {
      if (!this.auto) return;
      if (this.idx >= this.slides.length - 1) return this.stop();
      this.go(this.idx + 1);
      const sl = this.current();
      this.timer = setTimeout(tick, sl.step ? (Overview.dur || 0) + 2400 : 5200);
    };
    tick();
  },
  stop(silent) {
    this.auto = false; clearTimeout(this.timer);
    if (!silent && this.bAuto) this.bAuto.textContent = '自動で進める';
  },

  setOn(on) {
    this.stop();
    this.on = on; WX.state.guideOn = on;
    this.syncOn();
    Overview.deselect(true);
    if (document.body.classList.contains('drawer-open')) Panel.close(true);
    if (on) this.go(this.idx, true); else Overview.applyHome();
  },
  syncOn() { this.full.hidden = !this.on; this.mini.hidden = this.on; },

  /* ---------- rendering the card ---------- */
  renderGuide(sl) {
    this.partsEl.replaceChildren(...PARTS.map((name, p) => h('li', {},
      h('button', { class: 'part' + (p === sl.part ? ' now' : p < sl.part ? ' done' : ''), type: 'button', 'aria-current': p === sl.part ? 'step' : null, onclick: () => this.jumpPart(p) },
        h('i', { text: p + 1 }), h('span', { text: name })))));
    this.metaEl.textContent = `${PARTS[sl.part]}${sl.sub ? '　' + sl.sub : ''}　全体 ${this.idx + 1} / ${this.slides.length}`;
    this.titleEl.textContent = sl.title;
    this.textEl.replaceChildren(para(sl.text), sl.extra ? sl.extra() : null, sl.hint ? para(sl.hint, 'muted small') : null,
      sl.end ? h('p', { class: 'endnote', text: 'ここで旅は終わりです。「次へ」で先に進むか、パート ① から見直せます。' }) : null);
    this.chipsEl.replaceChildren(...((sl.cs || []).map((id) => CONCEPT_BY_ID[id] && h('button', { class: 'chip', type: 'button', text: CONCEPT_BY_ID[id].title.replace(/（.*）/, ''), onclick: () => Panel.open(id) }))));

    const acts = [];
    if (sl.tray) acts.push(h('button', { class: 'btn primary', type: 'button', text: 'この条件で旅をやり直す', onclick: () => { this.jumpPart(2); } }));
    if (sl.menu) {
      [['browser', '画面ラボ'], ['temp', '保管の寿命ラボ'], ['store', 'シートの読み書き'], ['server', 'GAS と外部サーバーの比較'], ['access', '通れる？シミュレーター']].forEach(([z, t]) =>
        acts.push(h('button', { class: `btn sm zbtn2 z-${z}`, type: 'button', text: t, onclick: () => Overview.openLab(z) })));
      acts.push(h('button', { class: 'btn sm zbtn2 z-access', type: 'button', text: '開発者ツールで覗かれるもの', onclick: () => { WX.state.openSection = 'devtools'; Overview.openLab('access'); } }));
      acts.push(h('button', { class: 'btn sm', type: 'button', text: '概念図鑑', onclick: () => Panel.glossary() }));
      acts.push(h('button', { class: 'btn sm primary', type: 'button', text: '自由に探索する', onclick: () => this.setOn(false) }));
    }
    this.actEl.replaceChildren(...acts);
    this.bPrev.disabled = this.idx === 0;
    this.bNext.disabled = this.idx === this.slides.length - 1;
    this.trayEl.hidden = !sl.tray;
    if (sl.tray) this.renderTray();
  },

  renderTray() {
    const st = WX.state;
    const change = (fn) => { fn(); st.step = -1; this.build(); this.idx = this.slides.findIndex((x) => x.tray); this.go(this.idx, false); };
    const cond = (label, hint, ctl, off) => h('div', { class: 'cond' + (off ? ' off' : '') }, h('label', {}, h('span', { class: 'cl', text: label }), ctl), h('span', { class: 'hint', text: hint }));
    const dis = (el, d) => { if (d) el.disabled = true; return el; };
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'サーバーの方式' }, [['gas', 'GAS'], ['ext', '外部サーバー']].map(([v, t]) =>
      h('button', { type: 'button', 'aria-pressed': st.mode === v, text: t, onclick: () => change(() => { st.mode = v; Overview.applyMode(); }) })));
    this.trayEl.replaceChildren(
      h('div', { class: 'cond' }, h('span', { class: 'cl', text: 'サーバーの方式' }), seg, h('span', { class: 'hint', text: '簡易サーバー（GAS）と本格サーバー' })),
      cond('操作', '読み出しか、書き込みか', selectEl([['read', '一覧を見る'], ['write', '感想を保存する']], st.op, (v) => change(() => { st.op = v; Overview.clearJourney(); })), false),
      cond('アクセスする人', '入口（ドメイン）と名簿は別の関門', selectEl([['member', '登録メンバー'], ['insider', '同じドメインの未登録の人'], ['outsider', 'ドメイン外の人']], st.who, (v) => change(() => { st.who = v; })), false),
      cond('キャッシュ', '一覧を見るときだけ', dis(selectEl([['no', '無い'], ['yes', 'ある']], st.cacheHit ? 'yes' : 'no', (v) => change(() => { st.cacheHit = v === 'yes'; })), st.op === 'write'), st.op === 'write'),
      cond('入力内容', '保存するときだけ', dis(selectEl([['ok', '正しい'], ['bad', '感想が空']], st.input, (v) => change(() => { st.input = v; })), st.op === 'read'), st.op === 'read'));
  },

  /* ---------- welcome ---------- */
  showWelcome() {
    const close = () => { try { localStorage.setItem('wx-welcomed', '1'); } catch (e) { /* ignore */ } WX.state.welcomed = true; ov.remove(); };
    const ov = h('div', { class: 'welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'wl-t' },
      h('div', { class: 'wcard' },
        h('h2', { id: 'wl-t', text: 'Web アプリ探検地図へようこそ' }),
        para('生成 AI などを使って Web アプリを作るとき、**全体像**と**技術的な背景**を理解する助けになるように作った教材です。条件を変えながら手順を進めると、Web アプリの中で何が起きているかが、地図の上に表示されます。'),
        h('div', { class: 'sample' }, h('h3', { text: '題材：架空の「授業ログ」アプリ' }),
          para('ある組織（`school.example` ドメイン）に参加している**登録メンバー**だけが、授業の日付と短い感想を記録するアプリです。Google スプレッドシートに紐づけた GAS で作り、記録はシートに保存する想定です。')),
        h('ol', { class: 'wsteps' },
          h('li', { html: inline('**画面の上のガイド**に沿って、「次へ」で進みます。地図が自動でズームします。') }),
          h('li', { html: inline('地図の**部屋をクリック**すると、その部屋にズームインします。') }),
          h('li', { html: inline('**白い部品をクリック**すると、その部品に寄って、右に解説が開きます。') })),
        h('div', { class: 'wbtns' },
          h('button', { class: 'btn primary', type: 'button', text: 'ガイドツアーを始める（おすすめ）', onclick: () => { close(); WX.state.guideOn = true; this.on = true; this.syncOn(); this.go(0, false); } }),
          h('button', { class: 'btn', type: 'button', text: '自由に探索する', onclick: () => { close(); this.setOn(false); } }))));
    Overview.wrap.append(ov);
    ov.querySelector('button').focus();
  },
};
try { if (localStorage.getItem('wx-welcomed')) WX.state.welcomed = true; } catch (e) { /* ignore */ }
