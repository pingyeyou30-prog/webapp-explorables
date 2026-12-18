'use strict';
/* core.js: DOM helpers, tiny syntax highlighter, shared app namespace */

const SVGNS = 'http://www.w3.org/2000/svg';

function mk(ns, tag, attrs, kids) {
  const el = ns ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('aria-') && typeof v === 'boolean') { el.setAttribute(k, String(v)); continue; }
    if (v == null || v === false) continue;
    if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const h = (tag, attrs, ...kids) => mk(false, tag, attrs, kids);
const s = (tag, attrs, ...kids) => mk(true, tag, attrs, kids);

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* `code` and **bold** inside plain Japanese text */
function inline(text) {
  return esc(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}
const para = (text, cls) => h('p', { html: inline(text), class: cls });

const KW = /(\/\/.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|of|while|new|true|false|null|undefined|async|await|switch|case|break|try|catch|throw)\b|\b(\d+(?:\.\d+)?)\b/gm;
function highlight(code) {
  return esc(code).replace(KW, (m, c, str, kw, num) => {
    if (c) return `<span class="tc">${c}</span>`;
    if (str) return `<span class="ts">${str}</span>`;
    if (kw) return `<span class="tk">${kw}</span>`;
    return `<span class="tn">${num}</span>`;
  });
}
function codeBlock(code, label) {
  const pre = h('pre', { class: 'code' }, h('code', { html: highlight(code) }));
  return label ? h('figure', { class: 'codefig' }, h('figcaption', { text: label }), pre) : pre;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => String(Math.round(n * 1e6) / 1e6);

/* shared namespace + cleanup registry (timers etc. that must stop when a view is replaced) */
const WX = {
  cleanups: [],        // panel-level (demo timers)
  stageCleanups: [],   // stage-level (animations, labs)
  addCleanup(fn) { this.cleanups.push(fn); },
  addStageCleanup(fn) { this.stageCleanups.push(fn); },
  runCleanups() { const c = this.cleanups; this.cleanups = []; c.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } }); },
  runStageCleanups() { const c = this.stageCleanups; this.stageCleanups = []; c.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } }); },
  state: { mode: 'gas', op: 'read', who: 'member', input: 'ok', cacheHit: false, step: -1 },
  zones: {
    browser: { label: 'ブラウザ', sub: 'フロントエンド', color: 'browser' },
    access: { label: 'アクセス制御', sub: 'ドメイン・認証・認可', color: 'access' },
    server: { label: 'サーバーサイド', sub: 'GAS と外部サーバー', color: 'server' },
    temp: { label: '一時保管', sub: '変数・キャッシュ・プロパティ', color: 'temp' },
    store: { label: '永続保管', sub: 'スプレッドシート・DB', color: 'store' },
  },
};

/* replaceChildren that ignores null / undefined / false (so conditional children never render as the text "null") */
(function () {
  const orig = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function (...kids) {
    return orig.apply(this, kids.flat(Infinity).filter((k) => k != null && k !== false));
  };
})();
