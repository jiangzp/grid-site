const language = document.querySelector('.language');
// Transfer only the example's grid choices to the next localized page in this tab.
// Links still work in browsers that disable storage or JavaScript.
const handoffKey = 'grid-demo-language';
let incoming;
let exampleState;
try {
  const note = sessionStorage.getItem(handoffKey);
  if (note) {
    sessionStorage.removeItem(handoffKey);
    const saved = JSON.parse(note);
    if (saved.to === document.documentElement.lang) incoming = saved;
  }
} catch { /* Storage unavailable. */ }

if (language) {
  const steps = [...document.querySelectorAll('.guide input[name=window]')];
  if (Number.isInteger(incoming?.step) && steps[incoming.step]) steps[incoming.step].checked = true;
  language.addEventListener('toggle', () => {
    if (language.open) for (const link of language.querySelectorAll('a')) link.hash = location.hash;
  });
  language.addEventListener('click', event => {
    const link = event.target.closest('a[hreflang]');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const step = steps.findIndex(input => input.checked);
    if (!exampleState && step < 0) return;
    try {
      sessionStorage.setItem(handoffKey, JSON.stringify({
        to: link.hreflang, step, demo: exampleState?.()
      }));
    } catch { /* Keep navigating normally. */ }
  });
  language.addEventListener('keydown', event => {
    if (event.key === 'Escape' && language.open) {
      language.open = false;
      language.querySelector('summary').focus();
    }
  });
  const close = event => {
    if (language.open && !language.contains(event.target)) language.open = false;
  };
  document.addEventListener('click', close);
  document.addEventListener('focusin', close);
  window.addEventListener('pagehide', () => { language.open = false; });
}

// Keep the visitor on the demo while reading setup, feedback or privacy details.
const setOpen = (button, open) => {
  const section = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', String(open));
  section.hidden = !open;
};
for (const button of document.querySelectorAll('.home button[aria-controls]')) {
  const section = document.getElementById(button.getAttribute('aria-controls'));
  if (location.hash === '#' + section.id) setOpen(button, true);
  button.addEventListener('click', () => {
    const open = section.hidden;
    const previous = button.parentElement.querySelector('button[aria-expanded=true]');
    if (open && previous) setOpen(previous, false);
    setOpen(button, open);
    if (open) {
      const visible = section.offsetHeight > window.innerHeight - 80 ? section.firstElementChild : section;
      visible.scrollIntoView({block:'nearest'});
    }
  });
}

const demo = document.querySelector('.demo');
if (demo) {
  const preview = demo.querySelector('.preview');
  const status = demo.querySelector('[role=status]');
  const targets = [...demo.querySelectorAll('.window')];
  const names = [...demo.querySelectorAll('.current-app [data-name]')];
  const tiles = [...demo.querySelectorAll('.tiles button')];
  const placements = new Map();
  const grids = [];
  const full = { frame: [0, 0, 1, 1], span: [-1], cells: [] };
  let active = demo.querySelector('.photo');
  let drag;
  let keys;
  let shown;

  // The desktop and the hover preview use identical fractions, even after a resize.
  function place(element, x, y, width, height) {
    element.style.left = x * 100 + '%';
    element.style.top = y * 100 + '%';
    element.style.setProperty('--w', width * 100 + '%');
    element.style.setProperty('--h', height * 100 + '%');
  }

  function announce(label) {
    const selected = names.find(name => !name.hidden);
    status.textContent = label ? selected.textContent + ' · ' + label : selected.textContent;
  }

  function markPlacement() {
    const area = !active.classList.contains('centered') && placements.get(active);
    for (const tile of tiles) {
      tile.setAttribute('aria-pressed', String(!!area && area.cells.includes(tile)));
    }
  }

  function highlight(area) {
    const placed = active.classList.contains('centered') ? null : placements.get(active);
    if (!drag && area && area.first === placed?.first && area.last === placed.last) area = null;
    if (area?.first === shown?.first && area?.last === shown?.last) return;
    shown?.cells.forEach(cell => cell.classList.remove('over'));
    shown = area;
    preview.hidden = !area;
    if (!area) return;
    area.cells.forEach(cell => cell.classList.add('over'));
    place(preview, ...area.frame);
    preview.firstElementChild.textContent = area.label;
  }

  function cancel() {
    drag = keys = null;
    highlight(null);
  }

  function arrange(target, area, centered = false) {
    target.classList.toggle('centered', centered);
    if (area) {
      place(target, ...area.frame);
      placements.set(target, area);
    } else {
      target.removeAttribute('style');
      placements.delete(target);
    }
  }

  function apply(area) {
    cancel();
    if (!area) return;
    arrange(active, area);
    markPlacement();
    announce(area.group + ' · ' + area.label);
  }

  function select(button) {
    cancel();
    for (const el of targets) el.setAttribute('aria-pressed', String(el === button));
    for (const name of names) name.hidden = name.dataset.name !== button.dataset.select;
    active = button;
    markPlacement();
    announce();
  }
  for (const button of targets) button.addEventListener('click', () => select(button));

  for (const button of demo.querySelectorAll('[data-action]')) {
    button.addEventListener('click', () => {
      cancel();
      switch (button.dataset.action) {
        case 'center': arrange(active, placements.get(active), true); break;
        case 'fill': arrange(active, full); break;
        case 'restore': arrange(active, null); break;
      }
      markPlacement();
      announce(button.getAttribute('aria-label'));
    });
  }

  for (const grid of demo.querySelectorAll('.tiles')) {
    const cells = [...grid.querySelectorAll('button')];
    const cols = Number(grid.dataset.columns);
    const rows = Number(grid.dataset.rows);
    const index = grids.length;
    grids.push(range);
    const col = i => i % cols;
    const row = i => Math.floor(i / cols);

    function range(a, b) {
      if (!Number.isInteger(a) || !Number.isInteger(b) || !cells[a] || !cells[b]) return null;
      const x = Math.min(col(a), col(b)), y = Math.min(row(a), row(b));
      const width = Math.abs(col(a) - col(b)) + 1, height = Math.abs(row(a) - row(b)) + 1;
      return {
        span: [index, a, b],
        first: cells[a], last: cells[b],
        group: grid.parentElement.getAttribute('aria-label'),
        label: a === b ? cells[a].getAttribute('aria-label') : width + ' × ' + height,
        frame: [x / cols, y / rows, width / cols, height / rows],
        cells: cells.filter((_, i) => col(i) >= x && col(i) < x + width && row(i) >= y && row(i) < y + height)
      };
    }

    function hit(event) {
      const box = grid.getBoundingClientRect();
      const x = Math.floor((event.clientX - box.left) * cols / box.width);
      const y = Math.floor((event.clientY - box.top) * rows / box.height);
      return x < 0 || x >= cols || y < 0 || y >= rows ? null : y * cols + x;
    }

    grid.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      const start = hit(event);
      if (start === null) return;
      keys = null;
      drag = { grid, id: event.pointerId, start };
      grid.setPointerCapture(event.pointerId);
      highlight(range(start, start));
    });
    grid.addEventListener('pointermove', event => {
      if (drag ? drag.grid !== grid || event.pointerId !== drag.id : event.pointerType !== 'mouse') return;
      keys = null;
      const i = hit(event);
      highlight(i === null ? null : range(drag?.start ?? i, i));
    });
    grid.addEventListener('pointerleave', () => { if (!drag && !keys) highlight(null); });
    grid.addEventListener('pointerup', event => {
      if (drag?.grid !== grid || event.pointerId !== drag.id) return;
      const end = hit(event);
      apply(end === null ? null : range(drag.start, end));
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      grid.addEventListener(type, event => { if (drag?.id === event.pointerId) cancel(); });
    }

    // One tab stop per grid. Arrow keys move within it, Shift extends the rectangle.
    cells.forEach((cell, i) => {
      cell.addEventListener('focus', () => {
        cells.forEach(el => { el.tabIndex = el === cell ? 0 : -1; });
        if (!drag && cell.matches(':focus-visible')) highlight(range(keys?.anchor ?? i, i));
      });
      cell.addEventListener('click', event => {
        // Pointer drags commit on pointerup. Keyboard and assistive clicks use click.
        if (event.detail === 0 && !drag) apply(range(keys?.anchor ?? i, i));
      });
      cell.addEventListener('keydown', event => {
        if (drag || event.metaKey || event.ctrlKey || event.altKey) return;
        let x = col(i), y = row(i);
        switch (event.key) {
          case 'ArrowLeft': x--; break;
          case 'ArrowRight': x++; break;
          case 'ArrowUp': y--; break;
          case 'ArrowDown': y++; break;
          default: return;
        }
        event.preventDefault();
        if (x < 0 || x >= cols || y < 0 || y >= rows) return;
        keys = event.shiftKey ? {anchor: keys?.anchor ?? i} : null;
        cells[y * cols + x].focus();
      });
    });
    grid.addEventListener('focusout', event => {
      if (!drag && !grid.contains(event.relatedTarget)) cancel();
    });
  }
  exampleState = () => ({
    active: targets.indexOf(active),
    windows: targets.map(target => ({
      selection: placements.get(target)?.span,
      centered: target.classList.contains('centered')
    }))
  });
  if (Array.isArray(incoming?.demo?.windows)) {
    // A translated page starts at the existing positions, without replaying the move.
    for (const target of targets) target.style.transition = 'none';
    targets.forEach((target, i) => {
      const item = incoming.demo.windows[i];
      const [grid, start, end] = Array.isArray(item?.selection) ? item.selection : [];
      const area = grid === -1 ? full : Number.isInteger(grid) && grids[grid]?.(start, end);
      arrange(target, area, item?.centered === true);
    });
    const index = incoming.demo.active;
    if (Number.isInteger(index) && targets[index]) select(targets[index]);
    void demo.offsetWidth;
    for (const target of targets) target.style.removeProperty('transition');
  }
  window.addEventListener('blur', cancel);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); });
}
