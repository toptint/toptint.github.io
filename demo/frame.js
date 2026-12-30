const box = document.querySelector('.demo-box');
const frame = box.querySelector('iframe');
const theme = document.getElementById('theme');
const sample = document.getElementById('sample');
const status = document.getElementById('scene-status');
let height = 540;

const preferDark = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  document.documentElement.dataset.theme = theme.value || (preferDark.matches ? 'dark' : 'light');
}
theme.addEventListener('change',applyTheme);
preferDark.addEventListener('change',applyTheme);
applyTheme();

function fit() {
  const scale = Math.min(1, box.clientWidth / 380);
  frame.style.transform = 'scale(' + scale + ')';
  frame.style.height = height + 'px';
  box.style.height = Math.ceil(height * scale) + 'px';
}

addEventListener('message', ({source,data}) => {
  if (source !== frame.contentWindow || !data) return;
  if (data.toptintDemo === 'size' && Number.isFinite(data.height) && data.height > 0) {
    height = Math.min(800,Math.ceil(data.height));
    fit();
  }
  if (data.toptintDemo === 'note' && typeof data.text === 'string') {
    document.getElementById('demo-note').textContent = data.text;
  }
  if (data.toptintDemo === 'reading' && typeof data.on === 'boolean') {
    sample.classList.toggle('reading',data.on);
    status.textContent = data.on ? 'After · Reading mode is on' : 'Before · Reading mode is off';
  }
});
new ResizeObserver(fit).observe(box);
