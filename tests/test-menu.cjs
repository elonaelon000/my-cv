const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Run with: node tests/test-menu.cjs
function element() {
  const classes = new Set();
  const attributes = new Map();
  const listeners = new Map();
  return {
    classList: {
      contains: (name) => classes.has(name),
      toggle(name, force = !classes.has(name)) {
        if (force) classes.add(name);
        else classes.delete(name);
        return force;
      },
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
    },
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    addEventListener: (name, callback) => listeners.set(name, callback),
    fire: (name, event = {}) => listeners.get(name)?.(event),
    focus() { this.focused = true; },
  };
}

const menu = element();
const nav = element();
const body = element();
const link = element();
const media = element();
const document = Object.assign(element(), {
  body,
  querySelector: (selector) => ({ '.menu-button': menu, '.nav': nav, '.site-header': element() })[selector],
  querySelectorAll: (selector) => selector === '.nav a' ? [link] : [],
  getElementById: () => ({}),
});
const window = Object.assign(element(), {
  matchMedia(query) { assert.equal(query, '(max-width: 760px)'); return media; },
});
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'), {
  document, window, IntersectionObserver: class { observe() {} },
});
function check(open) {
  assert.equal(nav.classList.contains('open'), open);
  assert.equal(menu.classList.contains('active'), open);
  assert.equal(body.classList.contains('menu-open'), open);
  assert.equal(menu.getAttribute('aria-expanded'), String(open));
  assert.equal(menu.getAttribute('aria-label'), open ? 'Close navigation' : 'Open navigation');
}
menu.fire('click'); check(true);
menu.fire('click'); check(false);
menu.fire('click'); link.fire('click'); check(false);
menu.fire('click');
document.fire('keydown', { key: 'Enter' }); check(true);
let prevented = false;
document.fire('keydown', { key: 'Escape', preventDefault() { prevented = true; } });
check(false); assert.equal(prevented, true); assert.equal(menu.focused, true);
menu.fire('click'); media.fire('change', { matches: true }); check(true);
media.fire('change', { matches: false }); check(false);
console.log('PASS: toggle, link dismissal, Escape and focus, labels, breakpoint and scroll lock');
