const demo = document.querySelector('.demo');
if (demo) {
  const preview = demo.querySelector('.preview');
  const hint = document.querySelector('.lede');
  const status = demo.querySelector('[role=status]');
  const targets = [...demo.querySelectorAll('[data-select]')];
  const tiles = [...demo.querySelectorAll('.tiles button')];
  const placements = new Map();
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
    const selected = demo.querySelector('.targets [aria-pressed=true]');
    status.textContent = label ? selected.textContent + ' · ' + label : selected.textContent;
    hint.textContent = selected.dataset.hint;
  }

  function markPlacement() {
    const area = placements.get(active);
    for (const tile of tiles) {
      tile.setAttribute('aria-pressed', String(!!area?.cells.includes(tile)));
    }
  }

  function highlight(area) {
    const placed = placements.get(active);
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

  function apply(area) {
    cancel();
    if (!area) return;
    active.classList.remove('centered');
    place(active, ...area.frame);
    placements.set(active, area);
    markPlacement();
    announce(area.group + ' · ' + area.label);
  }

  for (const button of targets) {
    button.addEventListener('click', () => {
      cancel();
      const id = button.dataset.select;
      for (const el of targets) el.setAttribute('aria-pressed', String(el.dataset.select === id));
      active = demo.querySelector('.window[aria-pressed=true]');
      markPlacement();
      announce();
    });
  }

  for (const button of demo.querySelectorAll('[data-action]')) {
    button.addEventListener('click', () => {
      cancel();
      active.classList.remove('centered');
      switch (button.dataset.action) {
        case 'center': active.classList.add('centered'); break;
        case 'fill': place(active, 0, 0, 1, 1); break;
        case 'restore': active.removeAttribute('style'); break;
      }
      placements.delete(active);
      markPlacement();
      announce(button.getAttribute('aria-label'));
    });
  }

  for (const grid of demo.querySelectorAll('.tiles')) {
    const cells = [...grid.querySelectorAll('button')];
    const cols = Number(grid.dataset.columns);
    const rows = Number(grid.dataset.rows);
    const col = i => i % cols;
    const row = i => Math.floor(i / cols);

    function range(a, b) {
      const x = Math.min(col(a), col(b)), y = Math.min(row(a), row(b));
      const width = Math.abs(col(a) - col(b)) + 1, height = Math.abs(row(a) - row(b)) + 1;
      return {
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
  window.addEventListener('blur', cancel);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); });
}
