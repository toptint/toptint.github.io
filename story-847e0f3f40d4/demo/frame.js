const box = document.querySelector('.demo-box');
const frame = box.querySelector('iframe');
const theme = document.getElementById('theme');
const sample = document.getElementById('sample');
const status = document.getElementById('scene-status');
const swedish = document.documentElement.lang === "sv";
let height = 540;

const people = document.querySelector('.people');
const storyAction = document.getElementById('story-action');
const pin = document.getElementById('browser-pin');
const menu = document.getElementById('toptint-menu');
const stories = {
  nora:{
    address:'Exempel · Pinterest',
    title:'Nora letar efter inredningsidéer',
    description:'Nora vill se foton från riktiga hem. Hon provar att dölja inspiration som är märkt som AI-genererad.',
    before:'Före · 18 bilder, varav 5 AI-märkta',
    after:'Efter · 13 bilder · de 5 AI-märkta är dolda'
  },
  sam:{
    address:'Exempel · YouTube',
    title:'Sam vill välja nästa video med mindre distraktion',
    description:'Sam vill välja utifrån titel och kanal. Han provar Video List, som visar samma videor i en lista utan miniatyrer.',
    before:'Före · Nio videor med miniatyrer',
    after:'Efter · Samma nio videor som lista med titel och kanal'
  },
  alex:{
    address:'kvallsbladet.example / Staden',
    title:'Alex vill varva ner på kvällen',
    description:'Alex provar en kvällsvy som tonar ner den ljusa sidan och gör förhandsvisningen stilla.',
    before:'Före · Ljus sida med rörlig förhandsvisning',
    after:'Efter · Varmare färger och stillbild'
  }
};
let person = 'nora';

function showStoryEffect(on) {
  sample.classList.toggle('is-after',on);
  if (person === 'nora') sample.querySelector('.pin-scroll').scrollTop = 0;
  if (person === 'sam') sample.querySelector('.video-scroll').scrollTop = 0;
  storyAction.textContent = on ? 'Visa före' : 'Visa efter';
  status.textContent = stories[person][on ? 'after' : 'before'];
}

function selectPerson(value) {
  if (!Object.hasOwn(stories,value) || value === person) return;
  document.getElementById(person + '-page').hidden = true;
  person = value;
  document.getElementById(person + '-page').hidden = false;
  sample.scrollTop = 0;
  const story = stories[person];
  document.getElementById('story-address').textContent = story.address;
  document.getElementById('story-title').textContent = story.title;
  document.getElementById('story-description').textContent = story.description;
  document.getElementById('demo-note').textContent = 'Prova Try it i popupen och återställ med Disable.';
  storyAction.disabled = true;
  showStoryEffect(false);
  const popup = new URL(frame.src);
  popup.searchParams.set('person',person);
  frame.src = popup.href;
}

function setMenu(open) {
  menu.hidden = !open;
  pin.setAttribute('aria-expanded',String(open));
  pin.setAttribute('aria-label',open ? 'Stäng Toptint' : 'Öppna Toptint');
  if (open) fit();
}

if (pin) {
  pin.addEventListener('click',() => setMenu(menu.hidden));
  addEventListener('keydown',event => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      pin.focus();
    }
  });
}

if (people) {
  storyAction.addEventListener('click',() => {
    frame.contentWindow.postMessage({toptintDemo:'story-toggle'},'*');
  });
  people.addEventListener('change',() => selectPerson(people.querySelector(':checked').value));
  selectPerson(people.querySelector(':checked').value);
}

const preferDark = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  document.documentElement.dataset.theme = theme.value || (preferDark.matches ? 'dark' : 'light');
}
theme.addEventListener('change',applyTheme);
preferDark.addEventListener('change',applyTheme);
applyTheme();

function fit() {
  if (!box.clientWidth) return;
  const scale = Math.min(1, box.clientWidth / 380);
  frame.style.transform = 'scale(' + scale + ')';
  frame.style.height = height + 'px';
  box.style.height = Math.ceil(height * scale) + 'px';
}

addEventListener('message', ({source,data}) => {
  if (source !== frame.contentWindow || !data) return;
  if (data.toptintDemo === 'story-close' && pin && !menu.hidden) {
    setMenu(false);
    pin.focus();
  }
  if (data.toptintDemo === 'size' && Number.isFinite(data.height) && data.height > 0) {
    height = Math.min(800,Math.ceil(data.height));
    fit();
  }
  if (data.toptintDemo === 'story-ready' && people && data.person === person) {
    storyAction.disabled = false;
  }
  if (data.toptintDemo === 'story' && people && data.person === person && typeof data.on === 'boolean') {
    showStoryEffect(data.on);
  }
  if (data.toptintDemo === 'note' && typeof data.text === 'string') {
    document.getElementById('demo-note').textContent = swedish ? 'Library öppnar hela biblioteket i Chrome. Välj kortet för det här exemplet i demon.' : data.text;
  }
  if (data.toptintDemo === 'reading' && typeof data.on === 'boolean') {
    sample.classList.toggle('reading',data.on);
    const labels = swedish ? ['Före · Läsläget är av', 'Efter · Läsläget är på'] : ['Before · Reading mode is off', 'After · Reading mode is on'];
    status.textContent = labels[Number(data.on)];
  }
});
new ResizeObserver(fit).observe(box);
