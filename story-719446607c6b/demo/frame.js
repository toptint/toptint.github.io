const box = document.querySelector('.demo-box');
const frame = box.querySelector('iframe');
const theme = document.getElementById('theme');
const sample = document.getElementById('sample');
const status = document.getElementById('scene-status');
const swedish = document.documentElement.lang === "sv";
let height = 540;

const people = document.querySelector('.people');
const storyAction = document.getElementById('story-action');
const stories = {
  nora:{
    address:'inspiration.example / Inredning',
    title:'Nora letar efter inredningsidéer',
    description:'Nora vill se foton från riktiga hem. Hon provar att dölja inspiration som är märkt som AI-genererad.',
    before:'Före · Tio bilder, varav fem AI-modifierade',
    after:'Efter · Fem AI-modifierade bilder har ersatts med foton'
  },
  sam:{
    address:'video.example / Rekommenderat',
    title:'Sam vill hitta musik till matlagningen',
    description:'Musik och andra videor ligger blandade i flödet. Sam provar ett läge som bara visar musik.',
    before:'Före · Sex klipp · musik blandas med andra videor',
    after:'Efter · Sex musikklipp · flödet har fyllts på'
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
  storyAction.textContent = on ? 'Visa före' : 'Visa efter';
  status.textContent = stories[person][on ? 'after' : 'before'];
}

function selectPerson(value) {
  if (!Object.hasOwn(stories,value) || value === person) return;
  document.getElementById(person + '-page').hidden = true;
  person = value;
  document.getElementById(person + '-page').hidden = false;
  const story = stories[person];
  document.getElementById('story-address').textContent = story.address;
  document.getElementById('story-title').textContent = story.title;
  document.getElementById('story-description').textContent = story.description;
  document.getElementById('demo-note').textContent = 'Knappen Visa efter använder Try it i Toptint-menyn. Visa före återställer ändringen.';
  storyAction.disabled = true;
  showStoryEffect(false);
  const popup = new URL(frame.src);
  popup.searchParams.set('person',person);
  frame.src = popup.href;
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
