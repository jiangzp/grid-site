const demo = document.querySelector('.demo');
if (demo) {
  const photo = demo.querySelector('.demo-window');
  const preview = demo.querySelector('.preview');
  const buttons = [...demo.querySelectorAll('button[data-position]')];
  const status = demo.querySelector('[role="status"]');
  const grid = demo.querySelector('.tiles');
  const cells = [...grid.querySelectorAll('button')];
  let drag;

  function apply(position) {
    photo.dataset.position = position;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.position === position));
    }
    status.textContent = buttons.find(b => b.dataset.position === position)?.dataset.result ?? status.dataset.end;
  }

  function highlight(range) {
    preview.hidden = !range;
    cells.forEach((cell, i) => cell.classList.toggle('over', !!range && i >= range.start && i <= range.end));
    if (range) preview.dataset.position = range.position;
  }

  function selection(event) {
    const box = grid.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX >= box.right ||
        event.clientY < box.top || event.clientY > box.bottom) return null;
    const at = Math.floor((event.clientX - box.left) * 3 / box.width);
    const anchor = drag?.anchor ?? at;
    const start = Math.min(anchor, at);
    const end = Math.max(anchor, at);
    const position = start === end ? cells[start].dataset.position :
      end - start === 2 ? 'fill' : start === 0 ? 'wide' : 'end';
    return { start, end, position };
  }

  function cancel() {
    drag = null;
    highlight(null);
  }

  grid.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const range = selection(event);
    if (!range) return;
    drag = { id: event.pointerId, anchor: range.start };
    grid.setPointerCapture(event.pointerId);
    highlight(range);
  });
  grid.addEventListener('pointermove', event => {
    if (drag ? drag.id === event.pointerId : event.pointerType === 'mouse') highlight(selection(event));
  });
  grid.addEventListener('pointerleave', () => { if (!drag) highlight(null); });
  grid.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    const range = selection(event);
    cancel();
    if (range) apply(range.position);
  });
  grid.addEventListener('lostpointercapture', event => { if (event.pointerId === drag?.id) cancel(); });
  window.addEventListener('blur', cancel);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); });

  for (const button of buttons) {
    button.addEventListener('click', event => {
      // The grid uses pointerup for drags. Native keyboard and assistive clicks still work.
      if (grid.contains(button) && event.detail !== 0) return;
      cancel();
      apply(button.dataset.position);
    });
  }
}
