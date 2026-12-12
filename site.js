const demo = document.querySelector('.demo');
if (demo) {
  const windowPreview = demo.querySelector('.demo-window');
  const buttons = demo.querySelectorAll('button[data-position]');
  const status = demo.querySelector('[role="status"]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      windowPreview.dataset.position = button.dataset.position;
      for (const item of buttons) {
        item.setAttribute('aria-pressed', String(item === button));
      }
      status.textContent = button.dataset.result;
    });
  }
}
