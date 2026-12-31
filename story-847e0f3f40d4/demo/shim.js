// The real popup uses an in-memory Chrome stand-in. The parent shows a sample of the Reading mode effect.
(() => {
  const event = {addListener() {}}, local = {}, session = {}, active = new Map();
  const person = new URLSearchParams(location.search).get('person');
  const scenes = {
    nora:{host:'inspiration.example',name:'Hide AI-labelled images',description:'Hide the images labelled as AI-generated in this example.'},
    sam:{host:'video.example',name:'Video List',description:'Show video titles and channels in a compact list without thumbnails.'},
    alex:{host:'kvallsbladet.example',name:'Evening view',description:'Use warmer colours and a still preview in this example.'}
  };
  const scene = Object.hasOwn(scenes,person) ? scenes[person] : null;
  const host = scene?.host ?? 'news.example.com';
  const source = scene ? 'demo-' + person : 'reading';
  let allowed = true;
  const post = data => {
    if (parent !== window) parent.postMessage(data,'*');
  };
  const library = async () => post({toptintDemo:'note',text:'In Chrome, Library opens the full Toptint library. Try Reading mode here.'});
  if (!navigator.locks) Object.defineProperty(navigator,'locks',{value:{request:async (name,work) => work()}});
  window.close = () => {};

  const area = store => ({
    get:async key => structuredClone(typeof key === 'string' ? (key in store ? {[key]:store[key]} : {}) : store),
    set:async obj => { Object.assign(store,structuredClone(obj)); },
    remove:async key => { for (const name of [key].flat()) delete store[name]; }
  });
  const scripts = () => globalThis.toptintDemoModules['scripts.js'].manager(chrome);
  window.chrome = {
    storage:{onChanged:event,local:area(local),session:area(session)},
    permissions:{onRemoved:event,
      contains:async () => allowed,
      request:async () => allowed = true,
      remove:async () => { allowed = false; return true; }},
    userScripts:{
      getScripts:async ({ids} = {}) => [...active.values()].filter(script => !ids || ids.includes(script.id)),
      register:async ([script]) => void active.set(script.id,script),
      update:async ([script]) => void active.set(script.id,script),
      unregister:async ({ids}) => void ids.forEach(id => active.delete(id)),
      configureWorld:async () => {},
      resetWorldConfiguration:async () => {}
    },
    tabs:{
      query:async () => {
        if (scene) {
          const {catalog} = globalThis.toptintDemoModules['catalog.js'];
          if (!catalog.some(entry => entry.id === source)) {
            catalog.push({id:source,...scene,category:'Demo',kind:'official',author:'Toptint',version:'1.0',license:null,permissions:['site'],code:'void 0;'});
          }
        }
        return [{id:1,url:'https://' + host + '/'}];
      },
      reload:async () => {
        const rows = await scripts().list();
        const on = rows.some(row => row.source === source && row.enabled && active.has(row.id));
        post({toptintDemo:scene ? 'story' : 'reading',person,on});
      },
      create:library
    },
    runtime:{id:'demo',getURL:path => path,openOptionsPage:library,
      sendMessage:async message => {
        if (message.type !== 'site-change') return {ok:false};
        try { await scripts().fromPopup(message); return {ok:true}; }
        catch (error) { return {ok:false,error:error.message}; }
      }}
  };

  if (scene) {
    const currentName = () => document.getElementById('name').textContent;
    addEventListener('keydown',event => { if (event.key === 'Escape') post({toptintDemo:'story-close'}); });
    addEventListener('DOMContentLoaded',() => {
      const ready = new MutationObserver(checkReady);
      function checkReady() {
        if (currentName() !== scene.name) return;
        ready.disconnect();
        post({toptintDemo:'story-ready',person});
      }
      ready.observe(document.body,{subtree:true,childList:true});
      checkReady();
    });
    addEventListener('message',({source:sender,data}) => {
      if (sender !== parent || data?.toptintDemo !== 'story-toggle') return;
      if (currentName() !== scene.name) {
        const card = [...document.querySelectorAll('.tiles button')].find(tile =>
          tile.querySelector('.label')?.textContent === scene.name);
        card?.click();
      }
      if (currentName() === scene.name) document.getElementById('act').click();
    });
  }
  const size = () => post({toptintDemo:'size',height:document.documentElement.offsetHeight});
  addEventListener('DOMContentLoaded',() => new ResizeObserver(size).observe(document.body));
})();
