'use strict';
/* live.js: what happens when the visitor really uses the small window.
   A button press runs the same journey as the guide, on the same map, with the camera following. */

const Live = {
  running: false, paused: false, cancel: false, skipFlag: false, stepOnce: false, wake: null, el: null, seq: 0, hideTimer: 0, lastLocal: 0,

  mountCap(wrap) {
    this.el = h('div', { class: 'livecap', hidden: true, role: 'status', 'aria-live': 'polite' });
    wrap.append(this.el);
    this.running = false; this.cancel = true;
    WX.addStageCleanup(() => { this.cancel = true; this.running = false; if (this.wake) this.wake(); });
  },

  caption({ meta, title, text, buttons }) {
    if (!this.el) return;
    clearTimeout(this.hideTimer);
    this.el.replaceChildren(h('div', { class: 'lm', text: meta }), h('h3', { text: title }), para(text), buttons ? h('div', { class: 'lb' }, buttons) : null);
    this.el.hidden = false;
  },
  hide() { clearTimeout(this.hideTimer); if (this.el) this.el.hidden = true; },
  /* the visitor moved on (guide buttons, zooming, ...): stop any running journey */
  abort() { if (this.running) { this.cancel = true; this.running = false; if (this.wake) this.wake(); } this.hide(); },

  wait(ms) { return new Promise((res) => { const t = setTimeout(res, ms); this.wake = () => { clearTimeout(t); res(); }; }); },

  /* typing is a browser-only event: show where it is handled, and say that the server is not involved */
  local() {
    if (this.running || App.view !== 'overview') return;
    const now = performance.now();
    if (now - this.lastLocal < 1200) return;
    this.lastLocal = now;
    Tour.stop();
    Overview.spot(['b-dom', 'b-js'], 'browser');
    this.caption({ meta: 'あなたの操作：入力', title: 'ブラウザの中だけで完結する処理', text: '文字を入力するたびに `input` イベントが起き、JavaScript が文字数を数えて、表示と保存ボタンを更新します。サーバーには何も送られていません。' });
    this.hideTimer = setTimeout(() => this.hide(), 6500);
  },

  /* the visitor flipped between the leaky and the safe design in the 通信 tab */
  designNote(secure) {
    if (this.running) return;
    this.caption({ meta: 'あなたの操作：設計を切り替え', title: secure ? '良い例：必要な項目だけを返す' : '悪い例：画面に使わない項目まで返す',
      text: secure ? '画面に必要な `date` と `note` だけを返します。記入者は、サーバーが決めます。' : 'シートの行をそのまま返すと、画面に出さない他人のメールアドレスまで、通信に入ります。開発者ツールの Network で読めます。' });
    this.hideTimer = setTimeout(() => this.hide(), 8000);
  },

  /* the visitor changed a CSS / HTML pattern */
  uiChanged(group) {
    if (this.running) return;
    Tour.stop();
    Overview.spot(group === 'structure' ? ['b-html', 'b-dom'] : ['b-css', 'b-dom'], 'browser');
    const [title, text] = UI_NOTE[group];
    this.caption({ meta: 'あなたの操作：見た目を変更', title, text });
    this.hideTimer = setTimeout(() => this.hide(), 9000);
  },

  async run(op) {
    if (this.running || App.view !== 'overview') return;
    const st0 = WX.state, f = DomWin.form;
    const note = (f.note || '').trim();
    const st = { mode: st0.mode, op, who: st0.liveWho || 'member', input: op === 'write' && !note ? 'bad' : 'ok', cacheHit: !!Sim.cache };
    const tok = ++this.seq;
    DomWin.lastOp = { op, date: (f.date || '').trim() || '12/24', note, ui: null };
    this.running = true; this.paused = false; this.cancel = false; this.skipFlag = false; this.stepOnce = false;
    Tour.stop();
    DomWin.beginLive(op);
    Overview.deselect(true);
    if (document.body.classList.contains('drawer-open')) Panel.close(true);

    const steps = buildSteps(st);
    steps.forEach((x, i) => { x.ui = i === 0 ? 'click' : x.dom ? (x.dom === 'added' ? 'ok-added' : 'ok-list') : x.end ? (x.label === '400' ? 'err-400' : 'err-403') : 'wait'; x.live = true; });
    const label = op === 'write' ? '「保存」を押した' : '「一覧を更新」を押した';
    const n = steps.length;

    for (let i = 0; i < n; i++) {
      if (this.cancel || tok !== this.seq) return;
      const step = steps[i];
      if (i === n - 1) { this.commit(step, f, note); DomWin.lastOp.ui = step.ui; }   // the pretend server finishes its work before the last screen update
      Overview.apply({ step, live: true }, true);
      const last = i === n - 1;
      this.caption({
        meta: `あなたの操作：${label}　手順 ${i + 1} / ${n}`, title: step.title, text: step.text,
        buttons: last
          ? [h('button', { class: 'btn sm', type: 'button', text: '閉じる', onclick: () => this.hide() }), h('span', { class: 'muted small', text: '操作は続けられます。ガイドに戻るには、上の「前へ・次へ」を押します。' })]
          : [h('button', { class: 'btn sm', type: 'button', text: this.paused ? '▶ 再開' : '⏸ 一時停止', onclick: (e) => { this.paused = !this.paused; e.target.textContent = this.paused ? '▶ 再開' : '⏸ 一時停止'; if (!this.paused && this.wake) this.wake(); } }),
            h('button', { class: 'btn sm', type: 'button', text: '次の手順へ', onclick: () => { this.stepOnce = true; if (this.wake) this.wake(); } }),
            h('button', { class: 'btn sm', type: 'button', text: '最後までスキップ', onclick: () => { this.skipFlag = true; if (this.wake) this.wake(); } })],
      });
      if (last) break;
      await this.wait((Overview.dur || 0) + 1700);
      while (this.paused && !this.stepOnce && !this.cancel && !this.skipFlag) await this.wait(300);
      this.stepOnce = false;
      if (this.skipFlag) { this.skipFlag = false; i = n - 2; }
    }
    if (tok === this.seq) this.running = false;
  },

  /* apply the pretend server's result */
  commit(step, f, note) {
    if (step.ui === 'ok-list') Sim.cache = Sim.logs.slice();
    else if (step.ui === 'ok-added') { Sim.logs.unshift({ d: f.date.trim() || '12/24', n: note, u: 'mika@school.example' }); Sim.cache = null; }
  },
};
