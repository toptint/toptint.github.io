const box = document.querySelector('.demo-box');
const frame = box.querySelector('iframe');
const theme = document.getElementById('theme');
const sample = document.getElementById('sample');
const status = document.getElementById('scene-status');
const swedish = document.documentElement.lang === "sv";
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
    document.getElementById('demo-note').textContent = swedish ? 'I Chrome öppnar Library hela Toptints bibliotek. Här kan du prova läsläget.' : data.text;
  }
  if (data.toptintDemo === 'reading' && typeof data.on === 'boolean') {
    sample.classList.toggle('reading',data.on);
    const labels = swedish ? ['Före · Läsläget är av', 'Efter · Läsläget är på'] : ['Before · Reading mode is off', 'After · Reading mode is on'];
    status.textContent = labels[Number(data.on)];
  }
});
new ResizeObserver(fit).observe(box);
