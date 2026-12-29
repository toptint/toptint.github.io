// Stands in for Chrome so the real popup can run on the website, as in tests/popup-visual.py.
// The popup believes it is open on news.example.com, a site shared with a connected AI. Everything is kept in memory:
// no page is changed, nothing is saved and nothing goes to the network.
// The AI is simulated by the page around the demo (demo/frame.js). What it saves goes through the extension's own
// save_script (ai-actions.js), as from a real assistant. Chrome reopens the popup after each step, so the frame reloads,
// and the page around keeps the state in its memory until the visitor leaves the page.
// What Chrome would do at this point is told to the page around the demo.
(() => {
  const event = {addListener() {}}, db = {}, active = new Map();
  const host = 'news.example.com', session = {};
  let allowed = true, asked = false, released = false, focus = null;
  const send = data => parent !== window && parent.postMessage({toptintDemo:'note',...data},'*');
  const tell = text => send({text});
  const elsewhere = () => tell('That opens Toptint’s own page with the whole library. It is not part of this demo.');

  // The state from the page around, or the start: an AI is connected and can read this site, nothing is added yet.
  const ready = new Promise(done => {
    if (parent === window) return done(null);
    addEventListener('message',({source,data}) => {
      if (source === parent && data?.toptintDemo === 'state') done(data.state);
    });
    parent.postMessage({toptintDemo:'hello'},'*');
  }).then(state => {
    if (!state) return void Object.assign(db,{'ai:connection':{demo:true},'ai:hosts':[host]});
    Object.assign(db,state.db);
    Object.assign(session,state.session);
    for (const [id,spec] of state.active) active.set(id,spec);
    allowed = state.allowed;
    focus = state.focus;
  });
  // Chrome opens the popup again with what was saved. focus is a tile the visitor would click next, and the demo clicks it.
  const reopen = (focus = null) => {
    parent.postMessage({toptintDemo:'state',state:{db,session,active:[...active],allowed,focus}},'*');
    location.reload();
  };
  addEventListener('DOMContentLoaded',() => ready.then(() => {
    if (!focus) return;
    const rows = document.getElementById('rows'), pick = () => {
      const tile = [...rows.querySelectorAll('.tiles button')].find(tile => tile.querySelector('.label')?.textContent === focus);
      if (!tile) return;
      focus = null;
      watch.disconnect();
      tile.click();
    };
    const watch = new MutationObserver(pick);
    watch.observe(rows,{childList:true,subtree:true});
    pick();
  }));

  // Secure pages have locks. Without them, one popup alone has nothing to wait for.
  if (!navigator.locks) Object.defineProperty(navigator,'locks',{value:{request:async (name,work) => work()}});
  // The popup closes itself in Chrome. Here it stays.
  window.close = () => {};
  // No Copy to the visitor's clipboard. The popup then says nothing about a copy.
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async () => { throw Error('Not in the demo.'); }}});

  const area = store => ({
    get:async key => { await ready; return structuredClone(typeof key === 'string' ? (key in store ? {[key]:store[key]} : {}) : store); },
    set:async obj => { await ready; Object.assign(store,structuredClone(obj)); },
    remove:async key => { await ready; for (const name of [key].flat()) delete store[name]; }
  });
  window.chrome = {
    storage:{onChanged:event,local:area(db),session:area(session)},
    permissions:{onRemoved:event,
      contains:async () => (await ready,allowed),
      request:async () => { await ready; if (!allowed) asked = true; return allowed = true; },
      remove:async () => { if (allowed) released = true; allowed = false; return true; }},
    userScripts:{
      getScripts:async ({ids} = {}) => (await ready,[...active.values()].filter(s => !ids || ids.includes(s.id))),
      register:async ([s]) => void active.set(s.id,s),
      update:async ([s]) => void active.set(s.id,s),
      unregister:async ({ids}) => void ids.forEach(id => active.delete(id)),
      configureWorld:async () => {},
      resetWorldConfiguration:async () => {}
    },
    tabs:{
      query:async () => [{id:1,url:'https://' + host + '/'}],
      reload:async () => {
        tell([
          asked && 'In Chrome, Chrome first asks if Toptint may change ' + host + '. The demo answers Allow for you.',
          released && 'Toptint gives up its access to ' + host + '.',
          'In Chrome, the news site would now reload.'
        ].filter(Boolean).join(' '));
        asked = released = false;
      },
      // Review opens My scripts in Toptint. The page around shows a simplified version of it.
      create:async ({url}) => {
        const id = /#script=([^&]+)/.exec(url)?.[1];
        const row = id && (await scripts().list()).find(row => row.id === decodeURIComponent(id));
        if (!row) return elsewhere();
        parent.postMessage({toptintDemo:'review',id:row.id,name:row.name,code:row.draftCode ?? row.code,draft:Boolean(row.draftCode),enabled:Boolean(row.enabled)},'*');
      }
    },
    runtime:{id:'demo',getURL:path => path,openOptionsPage:elsewhere,
      sendMessage:async message => {
        if (message.type === 'ai-share') {
          const hosts = (db['ai:hosts'] ?? []).filter(name => name !== message.host);
          db['ai:hosts'] = message.on ? [...hosts,message.host] : hosts;
          return {ok:true};
        }
        if (message.type !== 'site-change') return {ok:true};
        try { await scripts().fromPopup(message); return {ok:true}; }
        catch (error) { return {ok:false,error:error.message}; }
      }}
  };

  // Set by popup-demo.js (bygg.mjs): the same modules the popup uses.
  const modules = () => globalThis.toptintDemoModules;
  const scripts = () => modules()['scripts.js'].manager(chrome);
  const locked = work => navigator.locks.request('scripts',work);
  const aiScript = async () => {
    const ids = db['ai:scripts'] ?? [];
    return (await scripts().list()).find(row => ids.includes(row.id));
  };

  // What the simulated AI and the visitor do in the page around.
  addEventListener('message',async ({source,data}) => {
    if (source !== parent || typeof data !== 'object' || !data || !modules()) return;
    try {
      if (data.toptintDemo === 'save') {
        // As a real assistant: save_script, which saves a draft for review and turns nothing on.
        const run = modules()['ai-actions.js'].aiActions(chrome,scripts(),locked);
        const mine = await aiScript();
        const answer = await run('save_script',{host,name:data.name,code:data.code,...(mine ? {script_id:mine.id} : {})});
        send({saved:answer});
        return reopen();
      }
      if (data.toptintDemo === 'activate') {
        // What My scripts does with Activate (a new script) or Activate draft (a new version of one that is on).
        const row = (await scripts().list()).find(row => row.id === data.id);
        await locked(() => scripts().change(row.enabled && row.draftCode ? 'apply' : 'enable',{...row,originalCode:row.code}));
        tell(row.enabled ? 'The draft is active. In Chrome, reload the site.' : 'Activated. In Chrome, the change runs when the site loads.');
        return reopen(row.name);
      }
      if (data.toptintDemo === 'break') {
        // The site changes. Toptint's own counts from five page loads, made up here: the change worked three times
        // and then did nothing twice. The popup judges them with the extension's own code (health.js).
        const row = await aiScript();
        if (!row?.enabled) return tell('Turn the change on first.');
        const {accept} = modules()['health.js'], type = '0123456789abcdef';
        const load = kept => accept({two:{total:400,style:{kept}},eight:{total:400,style:{kept}}},row.code,type);
        db['health:' + row.id] = {activation:row.activation,salt:'demo',loads:[1,1,1,0,0].map(kept => ({at:Date.now(),...load(kept)}))};
        return reopen();
      }
    } catch (error) {
      send({error:error.message});
    }
  });

  // "No, ask my AI" opens the AI app with a question in Chrome. Here the question goes to the simulated AI instead.
  addEventListener('click',event => {
    const link = event.target.closest?.('#warnAsk');
    if (!link) return;
    event.preventDefault();
    send({question:decodeURIComponent(link.href.split('?q=')[1] ?? '')});
  },true);

  // The page around sets the height of the frame, which follows the popup.
  const size = () => parent !== window && parent.postMessage({toptintDemo:'size',height:document.documentElement.offsetHeight},'*');
  addEventListener('DOMContentLoaded',() => new ResizeObserver(size).observe(document.body));
})();
