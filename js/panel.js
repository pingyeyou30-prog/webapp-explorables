'use strict';
/* panel.js: right-hand explanation panel (home / concept card / glossary) */

const Panel = {
  el: null,
  cur: null,
  init(el) { this.el = el; },

  clear() { WX.runCleanups(); this.el.replaceChildren(); },

  /* the drawer: closed until something is clicked */
  show() { document.body.classList.add('drawer-open'); },
  close(silent) {
    const was = document.body.classList.contains('drawer-open');
    document.body.classList.remove('drawer-open');
    this.cur = null; this.clear();
    if (!silent && was && App.view === 'overview') Overview.onPanelClosed();
  },

  scrollIntoViewOnSmall() {
    if (matchMedia('(max-width: 980px)').matches) this.el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  },

  home() {
    this.close();
    return;
    this.cur = null; this.clear();
    const zones = Object.entries(WX.zones);
    this.el.append(
      h('div', { class: 'ph' }, h('span', { class: 'kicker', text: '解説パネル' }), h('h2', { text: '部品をクリックしてください' })),
      para('地図の**白い部品**をクリックすると、ここに技術や概念の解説が出ます。操作して試せるものもあります。'),
      para('題材は、架空のアプリ「授業ログ」です。ある組織の登録メンバーだけが、授業の日付と短い感想を記録します。'),
      h('h3', { class: 'sm', text: '領域へ移動' }),
      h('div', { class: 'zonelist' }, zones.map(([id, z]) =>
        h('button', { class: `zbtn z-${id}`, type: 'button', onclick: () => App.go(id) }, h('b', { text: z.label }), h('span', { text: z.sub })))),
      h('p', { class: 'muted small', text: 'ここは学習用の模式図です。数値は目安で、実際の仕様や制限は公式ドキュメントで確認してください。' }),
      h('button', { class: 'btn', type: 'button', text: '概念図鑑を開く', onclick: () => this.glossary() }));
  },

  open(id) {
    const c = CONCEPT_BY_ID[id];
    if (!c) return;
    this.cur = id; this.clear(); this.show();
    const head = h('div', { class: 'ph' },
      h('span', { class: `kicker z-${c.zone}`, text: WX.zones[c.zone].label + ' ・ ' + (CATS.find((x) => x[0] === c.cat) || [])[1] }),
      h('div', { class: 'phbtns' },
        h('button', { class: 'btn sm', type: 'button', text: '図鑑', onclick: () => this.glossary() }),
        h('button', { class: 'btn sm', type: 'button', 'aria-label': '閉じる', text: '閉じる', onclick: () => this.close() })),
      h('h2', { text: c.title }));
    const body = [
      para(c.one, 'lead'),
      h('div', { class: 'analogy' }, h('span', { text: 'たとえると' }), h('p', { html: inline(c.analogy) })),
      ...c.body.map((t) => para(t)),
    ];
    const demos = [].concat(c.demo || []).filter((k) => DEMOS[k]);
    if (demos.length) body.push(h('section', { class: 'demo' }, h('h3', { class: 'sm', text: '動かして確かめる' }), ...demos.map((k) => DEMOS[k]())));
    (c.codes || []).forEach((k) => body.push(codeBlock(k.code, k.label)));
    if (c.related && c.related.length) {
      body.push(h('h3', { class: 'sm', text: '関連する概念' }),
        h('div', { class: 'chips' }, c.related.map((r) => CONCEPT_BY_ID[r] && h('button', { class: 'chip', type: 'button', text: CONCEPT_BY_ID[r].title.replace(/（.*）/, ''), onclick: () => this.open(r) }))));
    }
    this.el.append(head, ...body);
    this.el.scrollTop = 0;
    this.scrollIntoViewOnSmall();
  },

  glossary() {
    this.cur = null; this.clear(); this.show();
    const list = h('div', { class: 'gl' });
    const q = h('input', { type: 'search', id: 'gl-q', placeholder: '用語で絞り込む（例: キャッシュ）', 'aria-label': '用語で絞り込む', oninput: draw });
    function draw() {
      const kw = q.value.trim().toLowerCase();
      list.replaceChildren(...CATS.map(([cid, cname]) => {
        const items = CONCEPTS.filter((c) => c.cat === cid && (!kw || (c.title + c.one).toLowerCase().includes(kw)));
        if (!items.length) return null;
        return h('div', { class: 'glcat' }, h('h3', { class: 'sm', text: cname }),
          items.map((c) => h('button', { class: `glitem z-${c.zone}`, type: 'button', onclick: () => Panel.open(c.id) }, h('b', { text: c.title }), h('span', { text: c.one }))));
      }));
      if (!list.children.length) list.append(h('p', { class: 'muted', text: '該当する概念がありません。' }));
    }
    draw();
    this.el.append(
      h('div', { class: 'ph' }, h('span', { class: 'kicker', text: '概念図鑑' }),
        h('button', { class: 'btn sm', type: 'button', text: '閉じる', onclick: () => this.close() }),
        h('h2', { text: `${CONCEPTS.length} の概念` })), q, list);
    this.scrollIntoViewOnSmall();
  },
};
