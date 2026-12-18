'use strict';
/* main.js: routing between the overview map and the zone labs */

const App = {
  view: null,
  stage: null,
  crumbs: null,

  go(id) {
    location.hash = id;
    this.route();
  },

  route() {
    let id = location.hash.replace('#', '');
    if (id !== 'overview' && !ZoneViews[id]) id = 'overview';
    if (id === this.view) return;
    const from = this.view && this.view !== 'overview' ? this.view : null;
    this.view = id;
    document.body.classList.toggle('view-overview', id === 'overview');
    WX.runStageCleanups();
    this.stage.replaceChildren();
    this.drawCrumbs();
    if (id === 'overview') {
      Overview.render(this.stage, from);
    } else {
      const wrap = h('div', { class: 'enter' });
      this.stage.append(wrap);
      ZoneViews[id](wrap);
    }
    window.scrollTo(0, 0);
  },

  drawCrumbs() {
    const parts = [h('button', { class: 'crumb', type: 'button', 'aria-current': this.view === 'overview' ? 'page' : null, text: '全体地図', onclick: () => this.go('overview') })];
    if (this.view !== 'overview') parts.push(h('span', { class: 'sep', 'aria-hidden': 'true', text: '›' }), h('span', { class: `crumb now z-${this.view}`, 'aria-current': 'page', text: WX.zones[this.view].label }));
    this.crumbs.replaceChildren(...parts);
  },

  start() {
    this.stage = document.getElementById('stage');
    this.crumbs = document.getElementById('crumbs');
    Panel.init(document.getElementById('panel'));
    document.getElementById('btn-glossary').addEventListener('click', () => Panel.glossary());
    addEventListener('hashchange', () => this.route());
    document.getElementById('btn-intro').addEventListener('click', () => {
      if (this.view !== 'overview') { this.go('overview'); }
      setTimeout(() => { if (!document.querySelector('.welcome')) Tour.showWelcome(); }, 60);
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) { Panel.close(); return; }
      if (this.view !== 'overview' || !Tour.on || e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
      if (document.querySelector('.welcome')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); Tour.next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); Tour.prev(); }
    });
    this.route();
  },
};

(function boot() {
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: WX.state }));
  const run = (d) => { if (d && d.state) Object.assign(WX.state, d.state); App.start(); };
  if (hot && hot.ready) hot.ready((d) => run(d)); else run(null);
})();
