// The real popup uses an in-memory Chrome stand-in. The parent shows a sample of the Reading mode effect.
(() => {
  const event = {addListener() {}}, local = {}, session = {}, active = new Map();
  const host = 'news.example.com';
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
      query:async () => [{id:1,url:'https://' + host + '/'}],
      reload:async () => {
        const rows = await scripts().list();
        const on = rows.some(row => row.source === 'reading' && row.enabled && active.has(row.id));
        post({toptintDemo:'reading',on});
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

  const size = () => post({toptintDemo:'size',height:document.documentElement.offsetHeight});
  addEventListener('DOMContentLoaded',() => new ResizeObserver(size).observe(document.body));
})();
