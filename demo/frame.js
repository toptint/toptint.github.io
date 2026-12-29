// Fits the demo into the page and plays the AI beside it. The popup keeps its real width of 380 px and is scaled down on
// narrow screens, and the frame is as tall as the popup. Notes from demo/shim.js are shown under the demo.
// The AI is simulated: fixed wishes, fixed answers and fixed code. What it saves goes to the real popup through shim.js.
// The state of the demo lives only here, in memory, and is gone when the page is left or reloaded.
const box = document.querySelector('.demo-box'), frame = box?.querySelector('iframe'), note = document.getElementById('demo-note');
const $ = id => document.getElementById(id);
let height = 0;
function fit() {
  const scale = Math.min(1,box.clientWidth / 380);
  frame.style.transform = scale < 1 ? 'scale(' + scale + ')' : '';
  if (height) {
    frame.style.height = height + 'px';
    box.style.height = Math.ceil(height * scale) + 'px';
  }
}

const wishes = [
  {say:'Hide the comments on this news site',name:'Hide comments',part:'Comments',old:'#comments',new:'#comments, [data-section="comments"]',
    why:'The site renamed its comments section, so my change found nothing to hide.'},
  {say:'Hide the newsletter pop-up',name:'Hide newsletter pop-up',part:'Newsletter pop-up',old:'.newsletter-modal',new:'.newsletter-modal, .signup-overlay',
    why:'The site gave its pop-up a new name, so my change found nothing to hide.'},
  {say:'Hide the “Most read” list',name:'Hide Most read',part:'“Most read” list',old:'.most-read',new:'.most-read, [data-module="trending"]',
    why:'The site moved the list into a new box, so my change found nothing to hide.'}
];
const code = (wish,selector) => '// ' + wish.say + '.\nconst style = document.createElement(\'style\');\n' +
  'style.textContent = \'' + selector.replaceAll('\'','\\\'') + ' { display: none !important; }\';\ndocument.head.append(style);\n';

// start → saving → draft → on → broken → fixing → fixed → done. after is the phase once the popup has reopened.
let state = null, phase = 'start', after = null, wish = wishes[0];

function add(parent, tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function say(who, text, from) {
  const bubble = add($('chat'),'p','',who);
  if (from) add(bubble,'small',from);
  add(bubble,'span',text);
  $('chat').scrollTop = $('chat').scrollHeight;
}
function button(text, onclick, className = '') {
  const node = add($('say'),'button',text,className);
  node.type = 'button';
  node.onclick = onclick;
  return node;
}
const hint = text => add($('say'),'p',text,'hint');
const toFrame = data => frame.contentWindow.postMessage({toptintDemo:data.type,...data},'*');

// The steps, the controls and the picture follow the phase. Each step is said once, here.
function draw() {
  const step = {start:1,saving:1,draft:2,on:3,broken:3,fixing:3,fixed:3,done:3}[phase];
  for (const item of document.querySelectorAll('#steps li')) {
    const n = Number(item.dataset.step);
    item.className = n < step || phase === 'done' ? 'done' : n === step ? 'now' : '';
    if (n === step && phase !== 'done') item.setAttribute('aria-current','step'); else item.removeAttribute('aria-current');
  }
  $('say').replaceChildren();
  if (phase === 'start') for (const one of wishes) button(one.say,() => choose(one),'wish');
  if (phase === 'draft') hint('The change waits in Toptint. Click Review there.');
  if (phase === 'on') {
    hint('It is on. Now pretend the news site changes its code.');
    button('The site changes',() => {
      after = 'broken';
      if (note) note.textContent = '';
      toFrame({type:'break'});
    },'block');
  }
  if (phase === 'broken') hint('Toptint noticed. Click No, ask my AI.');
  if (phase === 'fixed') hint('The fix waits in Toptint. Click Review there.');
  if (phase === 'done') hint('Fixed. Nothing ran without your click.');
  if (phase !== 'start') button('Start over',restart,'again');
  const hidden = phase === 'on' || phase === 'done';
  $('page-part').setAttribute('class',hidden ? 'gone' : phase === 'broken' || phase === 'fixing' || phase === 'fixed' ? 'back' : '');
  $('page-state').textContent = wish.part + ': ' + (hidden ? 'hidden' : phase === 'broken' || phase === 'fixing' || phase === 'fixed' ? 'back – the site changed' : 'shown');
}

function choose(one) {
  wish = one;
  phase = 'saving';
  $('say').replaceChildren();
  say('me',one.say + '.');
  toFrame({type:'save',name:one.name,code:code(one,one.old)});
}

function restart() {
  state = null;
  phase = 'start';
  wish = wishes[0];
  $('chat').replaceChildren();
  close();
  if (note) note.textContent = '';
  say('bot','Hi! Tell me what to change on news.example.com, and I will write it for Toptint.');
  draw();
  frame.src = 'demo/index.html';
}

// My scripts in Toptint, simplified: the code and the one button that turns it on.
function review({id,name,code,draft,enabled}) {
  const sheet = $('sheet');
  sheet.replaceChildren();
  add(sheet,'p','Toptint · My scripts – simplified for the demo','sheet-tag');
  add(sheet,'h3',name);
  add(sheet,'p',enabled ? 'On · Saved by your AI · New version waiting' : 'Saved by your AI · Draft · not running','sheet-state');
  add(sheet,'pre',code);
  add(sheet,'p','Only turn on code you understand.','sheet-warn');
  const row = add(sheet,'div','','sheet-row');
  const go = add(row,'button',enabled && draft ? 'Activate draft' : 'Activate','block');
  const back = add(row,'button','Back','back');
  go.onclick = () => {
    close();
    after = phase === 'draft' ? 'on' : phase === 'fixed' ? 'done' : null;
    toFrame({type:'activate',id});
  };
  back.onclick = close;
  sheet.hidden = false;
  go.focus();
}
function close() { $('sheet').hidden = true; }

if (frame) {
  addEventListener('message',({source,data}) => {
    if (source !== frame.contentWindow || typeof data !== 'object' || !data) return;
    if (data.toptintDemo === 'size' && data.height > 0) {
      height = Math.min(600,Math.ceil(data.height));
      fit();
    }
    if (data.toptintDemo === 'hello') toFrame({type:'state',state});
    if (data.toptintDemo === 'state') {
      state = data.state;
      if (after) {
        phase = after;
        after = null;
        draw();
      }
    }
    if (data.toptintDemo === 'review') review(data);
    if (data.toptintDemo !== 'note') return;
    if (typeof data.text === 'string' && note) note.textContent = data.text;
    if (data.saved) {
      if (phase === 'saving') {
        say('bot','I wrote “' + wish.name + '” and saved it in Toptint as a draft. Nothing runs until you review it and turn it on.');
        phase = 'draft';
      } else if (phase === 'fixing') {
        say('bot',wish.why + ' I saved a fixed version in Toptint. Review it there.');
        phase = 'fixed';
      }
      draw();
    }
    if (typeof data.error === 'string') {
      // An answer to the AI's save goes to the AI. Anything else is Toptint's own message under the demo.
      if (phase === 'saving' || phase === 'fixing') say('bot','Toptint answered: ' + data.error);
      else if (note) note.textContent = data.error;
      if (phase === 'saving') phase = 'start';
      if (phase === 'fixing') phase = 'broken';
      after = null;
      draw();
    }
    if (data.text === 'Turn the change on first.') after = null;
    if (typeof data.question === 'string' && phase === 'broken') {
      say('me',data.question,'Sent with No, ask my AI');
      phase = 'fixing';
      draw();
      toFrame({type:'save',name:wish.name,code:code(wish,wish.new)});
    }
  });
  new ResizeObserver(fit).observe(box);
  // The frame asks for the state when it loads. Before that the panel starts on its own.
  say('bot','Hi! Tell me what to change on news.example.com, and I will write it for Toptint.');
  draw();
}
