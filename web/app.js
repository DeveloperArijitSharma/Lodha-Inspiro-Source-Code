/* Lodha Inspiro Web
 * Browser-first port of the supplied Flutter app.
 * Supabase owns authenticated cloud data; demo mode uses localStorage/IndexedDB.
 */
(() => {
  'use strict';

  const CONFIG = window.INSPIRO_CONFIG || {};
  const STORE_KEY = 'lodha_inspiro_web_v1';
  const PREF_KEY = 'lodha_inspiro_preferences_v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const nowIso = () => new Date().toISOString();
  const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmtDate = value => value ? new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}) : 'No due date';
  const fmtTime = value => value ? new Date(value).toLocaleString(undefined,{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}) : '';
  const fmtBytes = size => { const n=Number(size||0); if(n<1024)return `${n} B`; if(n<1048576)return `${(n/1024).toFixed(1)} KB`; if(n<1073741824)return `${(n/1048576).toFixed(1)} MB`; return `${(n/1073741824).toFixed(1)} GB`; };
  const initials = value => String(value||'S').trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||'').join('') || 'S';
  const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));

  const ICONS = {
    'layout-dashboard':'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'sparkles':'<path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z"/><path d="m5 3 .7 1.8L7.5 5.5l-1.8.7L5 8l-.7-1.8-1.8-.7 1.8-.7L5 3Z"/>',
    'book-open':'<path d="M12 7v14"/><path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3a4 4 0 0 0-4 2 4 4 0 0 0-4-2H5a2 2 0 0 1-2-2Z"/>',
    'graduation-cap':'<path d="m2 10 10-5 10 5-10 5-10-5Z"/><path d="M6 12v5c3.5 3 8.5 3 12 0v-5"/><path d="M22 10v6"/>',
    'folder':'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M3 9h18"/>',
    'messages-square':'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
    'megaphone':'<path d="m3 11 18-5v12L3 13v-2Z"/><path d="M11.6 15.4 13 21h-4l-2-6.7"/><path d="M5 10.4V5"/>',
    'settings':'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2A1.7 1.7 0 0 0 7.8 17l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1A1.7 1.7 0 0 0 4.2 12.7H4a1.7 1.7 0 0 1 0-3.4h.2A1.7 1.7 0 0 0 5.4 6.4l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1A1.7 1.7 0 0 0 10.7 2.8v-.2a1.7 1.7 0 0 1 3.4 0v.2A1.7 1.7 0 0 0 17 4.1l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.2Z"/>',
    'search':'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    'circle-help':'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-.8 1-2 1.1-2 2.5"/><path d="M12 17h.01"/>',
    'sun-moon':'<path d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6"/><path d="M16 12a4 4 0 0 1-4 4 4.2 4.2 0 0 1-2-.5A6 6 0 0 0 17.5 8a4.2 4.2 0 0 1 .5 2 4 4 0 0 1-2 2Z"/>',
    'menu':'<path d="M4 6h16M4 12h16M4 18h16"/>',
    'plus':'<path d="M12 5v14M5 12h14"/>',
    'arrow-up-right':'<path d="M7 17 17 7M7 7h10v10"/>',
    'arrow-left':'<path d="m15 18-6-6 6-6M9 12h12"/>',
    'copy':'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    'check':'<path d="m5 12 4 4L19 6"/>',
    'more-horizontal':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    'file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    'upload':'<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M20 16v4H4v-4"/>',
    'download':'<path d="M12 4v12m-5-5 5 5 5-5"/><path d="M4 20h16"/>',
    'trash':'<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
    'edit':'<path d="m15 5 4 4M4 20l4-.8L19.5 7.7a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z"/>',
    'send':'<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
    'paperclip':'<path d="m21.4 11.1-8.5 8.5a5.7 5.7 0 0 1-8-8l9.2-9.2a3.8 3.8 0 0 1 5.4 5.4l-9.2 9.2a1.9 1.9 0 0 1-2.7-2.7l8.5-8.5"/>',
    'calendar':'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'clock':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    'database':'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    'activity':'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    'shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    'book':'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    'file':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    'image':'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    'folder-plus':'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M12 11v6m-3-3h6"/>',
    'bell':'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    'user':'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    'log-out':'<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
    'x':'<path d="m18 6-12 12M6 6l12 12"/>',
    'external-link':'<path d="M14 3h7v7m0-7L10 14"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'file-plus':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6m-3 3h6"/>',
    'list-checks':'<path d="m3 5 2 2 4-4M3 12l2 2 4-4M3 19l2 2 4-4M13 6h8M13 13h8M13 20h8"/>',
    'cloud':'<path d="M20 16.2A4.5 4.5 0 0 0 18 7.5a6 6 0 0 0-11.7 1.6A4 4 0 0 0 6 17h12"/>',
    'cloud-upload':'<path d="M16 16l-4-4-4 4m4-4v9"/><path d="M20 16.2A4.5 4.5 0 0 0 18 7.5a6 6 0 0 0-11.7 1.6A4 4 0 0 0 6 17h3"/>',
    'refresh':'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/>',
    'filter':'<path d="M4 5h16M7 12h10m-7 7h4"/>',
    'file-search':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"/><path d="M14 2v6h6M18 18l3 3m-1-5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>',
    'book-copy':'<path d="M8 8V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M4 6h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/>',
    'check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
    'alert-circle':'<circle cx="12" cy="12" r="9"/><path d="M12 8v5m0 3h.01"/>',
    'terminal':'<path d="m4 17 6-6-6-6m8 14h8"/>',
    'link':'<path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/>',
    'wand':'<path d="m15 4 5 5M4 20l11-11 5 5L9 25"/><path d="m4 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
    'book-mark':'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    'arrow-down':'<path d="M12 4v16m-6-6 6 6 6-6"/>',
    'check-square':'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    'circle-plus':'<circle cx="12" cy="12" r="9"/><path d="M12 8v8m-4-4h8"/>',
    'file-up':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6m-3 3 3-3 3 3"/>',
    'message-circle':'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
  };
  const icon = (name, cls='') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.file}</svg>`;
  const supabaseLoader = (extra='') => `<span class="supabase-loader ${extra}" role="status" aria-label="Loading"><span class="supabase-loader-orbit"></span><img src="assets/brand/supabase-logo.svg" alt=""></span>`;
  const GROQ_EXAMPLE_KEY = 'gsk_REPLACE_WITH_YOUR_GROQ_API_KEY';

  const seedData = () => ({
    notebooks:[
      {id:'nb_science',title:'Biology · Chapter 4',summary:'Leaf, flower and plant structures',created_at:'2026-12-15T09:30:00.000Z'},
      {id:'nb_computers',title:'Computer Science',summary:'Systems, memory and the internet',created_at:'2026-12-12T11:10:00.000Z'}
    ],
    sources:{nb_science:[{id:'src_leaf',title:'Leaf notes.txt',mime_type:'text/plain',text_content:'A leaf is the flat, green part of a plant. It mainly makes food by photosynthesis. The broad flat part is called the lamina. The petiole attaches the leaf to the stem. Veins carry water and food and help support the leaf. Stomata are tiny pores that allow gas exchange.',created_at:'2026-12-15T09:40:00.000Z'}],nb_computers:[{id:'src_ram',title:'Memory basics.md',mime_type:'text/markdown',text_content:'RAM is temporary, working memory used by programs while they run. ROM stores permanent instructions. Cache is very fast memory close to the CPU. Secondary storage includes SSDs and hard disks.',created_at:'2026-12-12T11:20:00.000Z'}]},
    notebookMessages:{nb_science:[{id:'m_s1',is_user:true,text:'What are the main parts of a leaf?',created_at:'2026-12-15T09:45:00.000Z'},{id:'m_s2',is_user:false,text:'The main parts described in your source are the lamina (the broad flat part), petiole (which attaches the leaf to the stem), veins (which transport materials and support the leaf), and stomata (tiny pores for gas exchange).',created_at:'2026-12-15T09:45:04.000Z'}],nb_computers:[]},
    notes:{nb_science:[{id:'note_1',title:'Leaf structure recap',content:'Lamina: broad flat surface.\nPetiole: joins leaf to stem.\nVeins: transport and support.\nStomata: gas exchange.',updated_at:'2026-12-15T10:00:00.000Z'}],nb_computers:[]},
    courses:[{id:'course_bio',name:'Biology',section:'Class 6',description:'Plant life and human biology'},{id:'course_cs',name:'Computer Studies',section:'Class 6',description:'Digital systems and computing'}],
    assignments:[{id:'as_1',course_id:'course_bio',title:'Parts of a flower',description:'Draw a labelled flower and write the function of each main part.',due_at:'2026-12-23T18:00:00.000Z',created_at:'2026-12-16T08:00:00.000Z'},{id:'as_2',course_id:'course_cs',title:'Input and output devices',description:'Give five examples each and explain one use for each.',due_at:'2026-12-26T18:00:00.000Z',created_at:'2026-12-14T08:00:00.000Z'}],
    submissions:[],
    files:[{id:'file_1',name:'Biology revision.txt',extension:'txt',mime_type:'text/plain',size_bytes:1380,category:'school_work',content:'Biology revision\nLeaf: lamina, petiole, veins and stomata.\nFlower: sepals, petals, stamens and pistil.',created_at:'2026-12-15T10:15:00.000Z'},{id:'file_2',name:'Computer notes.md',extension:'md',mime_type:'text/markdown',size_bytes:920,category:'documents',content:'# Computer notes\n\nRAM is temporary memory. ROM stores permanent instructions.',created_at:'2026-12-12T12:30:00.000Z'}],
    folders:[],
    chats:[{id:'chat_demo_1',chat_name:'Class 6 Study Group',chat_type:'group'},{id:'chat_demo_2',chat_name:'Science Class',chat_type:'teacher'}],
    messages:{chat_demo_1:[{id:'msg_d1',sender_id:'teacher-demo',text:'Welcome to the study group! Share your revision questions here.',created_at:'2026-12-18T10:00:00.000Z'},{id:'msg_d2',sender_id:'demo-user',text:'I have added my biology notes to the notebook.',created_at:'2026-12-18T10:02:00.000Z'}],chat_demo_2:[{id:'msg_d3',sender_id:'teacher-demo',text:'Remember to complete the flower diagram before Friday.',created_at:'2026-12-18T08:30:00.000Z'}]},
    announcements:[{id:'ann_1',title:'Winter learning week',body:'A series of revision sessions will run this week. Check your classwork for the updated timetable.',created_at:'2026-12-18T09:00:00.000Z'},{id:'ann_2',title:'Library reminder',body:'Please return borrowed books before the winter break.',created_at:'2026-12-16T12:00:00.000Z'}],
    aiMessages:[{role:'assistant',content:'Welcome to Inspiro AI. I can help explain concepts, brainstorm project ideas, or make a revision plan. Add your Groq API key in Settings to enable live AI responses.',created_at:nowIso()}]
  });

  let local = loadLocal();
  function loadLocal(){ try{return {...seedData(),...(JSON.parse(localStorage.getItem(STORE_KEY)||'{}'))};}catch{return seedData();} }
  function saveLocal(){ try{localStorage.setItem(STORE_KEY,JSON.stringify(local));}catch(err){console.warn('Local save skipped',err);} }
  let prefs = (()=>{try{return JSON.parse(localStorage.getItem(PREF_KEY)||'{}')}catch{return {}}})();
  let supa = null;
  let session = null;
  let isDemo = false;
  let currentPage = 'overview';
  let selectedNotebook = null;
  let notebookTab = 'chat';
  let currentFolder = null;
  let fileFilter = 'all';
  let fileSearch = '';
  let selectedChat = null;
  let messageChannel = null;
  let authIsSignup = false;
  let settingsTab = 'profile';
  let pageCache = {};
  let busy = false;

  function applyTheme(){document.documentElement.dataset.theme=prefs.theme||'dark';}
  function persistPrefs(){localStorage.setItem(PREF_KEY,JSON.stringify(prefs));applyTheme();}
  function userId(){return session?.user?.id||'demo-user';}
  function userName(){return session?.user?.user_metadata?.username||session?.user?.user_metadata?.name||prefs.displayName||session?.user?.email?.split('@')[0]||'Student';}
  function userEmail(){return session?.user?.email||'Local demo account';}
  function isLive(){return !!(supa&&session&&!isDemo);}
  function paintAvatar(element, name){
    if(!element)return;
    element.replaceChildren();
    if(prefs.profilePhotoDataUrl){
      const image=document.createElement('img');image.src=prefs.profilePhotoDataUrl;image.alt=`${name} profile picture`;element.append(image);element.classList.add('has-photo');
    }else{element.textContent=initials(name);element.classList.remove('has-photo');}
  }
  function updateUserChrome(){
    const name=userName(), email=userEmail();
    $('#profile-name').textContent=name;$('#profile-email').textContent=email;
    paintAvatar($('#profile-avatar'),name);paintAvatar($('#topbar-avatar'),name);
    $('#workspace-mode-label').textContent='Student workspace';
    $('#environment-tag').textContent='v2.2.6';$('#environment-tag').classList.add('live');
    $('#connection-label').textContent='Workspace ready';
    $('#connection-detail').textContent=isLive()?'Your learning space is synced.':'Your learning space is saved on this device.';
    $('#connection-dot').style.background='var(--brand)';
    $('#connection-action').textContent='Profile';
  }
  function showShell(){
    $('#auth-screen').classList.add('hidden');$('#app-shell').classList.remove('hidden');
    updateUserChrome();renderPage();
  }
  function showAuth(){ $('#app-shell').classList.add('hidden');$('#auth-screen').classList.remove('hidden'); }
  function toast(message,type='success'){
    const node=document.createElement('div');node.className=`toast ${type==='error'?'error':''}`;node.innerHTML=`<span class="toast-mark"></span><span>${esc(message)}</span>`;$('#toast-region').append(node);setTimeout(()=>node.remove(),3700);
  }
  function setAuthMode(signup){
    authIsSignup=signup;$('#auth-title').textContent=signup?'Create your Inspiro account':'Welcome back, student';$('#auth-subtitle').textContent=signup?'Set up your student workspace.':'Sign in to continue to your workspace.';$('#auth-submit').innerHTML=signup?'Create account <span class="button-arrow">↗</span>':'Sign in <span class="button-arrow">↗</span>';$('#auth-switch-copy').textContent=signup?'Already have an account?':'New to Inspiro?';$('#auth-switch').textContent=signup?'Sign in':'Create an account';$('#auth-name-label').classList.toggle('hidden',!signup);$('#auth-name').classList.toggle('hidden',!signup);$('#auth-name').required=signup;$('#auth-password').autocomplete=signup?'new-password':'current-password';
  }
  function initSupabase(){
    try{
      const projectUrl=prefs.supabaseUrl||CONFIG.supabaseUrl;
      const publishableKey=prefs.supabaseKey||CONFIG.supabasePublishableKey;
      if(window.supabase?.createClient && projectUrl && publishableKey){
        supa=window.supabase.createClient(projectUrl,publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
        $('#auth-connection-note').textContent='Secure student sign-in is ready.';
        supa.auth.onAuthStateChange((_event,newSession)=>{
          if(newSession){session=newSession;isDemo=false;localStorage.removeItem('lodha_inspiro_demo');showShell();}
          else if(!isDemo){session=null;showAuth();}
        });
        return true;
      }
      $('#auth-connection-note').textContent='Supabase SDK did not load. Demo mode is available offline.';
      return false;
    }catch(err){console.error(err);$('#auth-connection-note').textContent='Supabase setup could not initialise. You can still explore demo mode.';return false;}
  }
  function initLiquidCursor(){
    const orb=$('#liquid-cursor');if(!orb||!window.matchMedia('(pointer:fine)').matches||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let targetX=-400,targetY=-400,currentX=-400,currentY=-400,frame=0,visible=false;
    const tick=()=>{
      currentX+=(targetX-currentX)*.17;currentY+=(targetY-currentY)*.17;
      orb.style.transform=`translate3d(${currentX}px,${currentY}px,0) translate(-50%,-50%)`;
      if(Math.abs(targetX-currentX)>.25||Math.abs(targetY-currentY)>.25)frame=requestAnimationFrame(tick);else frame=0;
    };
    document.addEventListener('pointermove',event=>{
      if($('#app-shell')?.classList.contains('hidden')||document.body.classList.contains('liquid-cursor-off'))return;
      targetX=event.clientX;targetY=event.clientY;if(!visible){orb.classList.add('visible');visible=true;}if(!frame)frame=requestAnimationFrame(tick);
    },{passive:true});
    document.addEventListener('pointerleave',()=>{orb.classList.remove('visible');visible=false;},{passive:true});
    document.body.classList.toggle('liquid-cursor-off',prefs.liquidCursor===false);
  }

  async function boot(){
    applyTheme();setAuthMode(false);initLiquidCursor();
    $$('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});
    $$('.nav-item').forEach(btn=>btn.addEventListener('click',()=>navigate(btn.dataset.page)));
    $('#auth-switch').addEventListener('click',()=>setAuthMode(!authIsSignup));
    $('#auth-form').addEventListener('submit',handleAuthSubmit);
    $('#demo-enter').addEventListener('click',()=>{isDemo=true;session={user:{id:'demo-user',email:'student@demo.in',user_metadata:{username:'Student'}}};localStorage.setItem('lodha_inspiro_demo','1');showShell();toast('Demo workspace ready. Your changes stay in this browser.');});
    $('#mobile-menu').addEventListener('click',toggleMobileSidebar);$('#mobile-scrim').addEventListener('click',closeMobileSidebar);
    $('#sidebar-collapse').addEventListener('click',()=>$('#sidebar').classList.toggle('collapsed'));
    $('#theme-toggle').addEventListener('click',()=>{prefs.theme=(prefs.theme||'dark')==='dark'?'light':'dark';persistPrefs();toast(`Switched to ${prefs.theme} theme.`);});
    $('#profile-button').addEventListener('click',()=>navigate('settings'));$('#topbar-user').addEventListener('click',()=>navigate('settings'));
    $('#connection-action').addEventListener('click',()=>{settingsTab='profile';navigate('settings');});
    $('#help-button').addEventListener('click',()=>showHelp());
    $('#global-search-open').addEventListener('click',openSearch);
    $('#global-search-input').addEventListener('input',renderSearchResults);
    $('#global-search-input').addEventListener('keydown',e=>{if(e.key==='Enter'){const first=$('.search-result');first?.click();}});
    $('#search-overlay').addEventListener('click',e=>{if(e.target.id==='search-overlay')closeSearch();});
    document.addEventListener('keydown',handleGlobalKeys);
    document.addEventListener('click',handleActions);
    document.addEventListener('submit',handleForms);
    document.addEventListener('change',handleChanges);
    initSupabase();
    if(localStorage.getItem('lodha_inspiro_demo')==='1'){
      isDemo=true;session={user:{id:'demo-user',email:'student@demo.in',user_metadata:{username:'Student'}}};showShell();
    }else if(supa){
      try{const {data,error}=await supa.auth.getSession();if(error)throw error;if(data?.session){session=data.session;isDemo=false;showShell();}else showAuth();}
      catch(error){console.warn('Session check:',error);$('#auth-connection-note').textContent='Connected to the project endpoint. Sign in to continue.';showAuth();}
    }else showAuth();
  }
  async function handleAuthSubmit(event){
    event.preventDefault();if(!supa){toast('Supabase SDK is unavailable. Use demo mode or open the app with an internet connection.', 'error');return;}
    const email=$('#auth-email').value.trim(),password=$('#auth-password').value,name=$('#auth-name').value.trim();
    if(!email||!password){toast('Enter your email and password.','error');return;}
    const btn=$('#auth-submit');btn.disabled=true;btn.textContent=authIsSignup?'Creating account…':'Signing in…';
    try{
      if(authIsSignup){
        const {data,error}=await supa.auth.signUp({email,password,options:{data:{username:name||email.split('@')[0]}}});if(error)throw error;
        if(data.session){session=data.session;isDemo=false;showShell();toast('Your account is ready.');}
        else{toast('Account created. Check your email if confirmation is enabled.');setAuthMode(false);}
      }else{
        const {data,error}=await supa.auth.signInWithPassword({email,password});if(error)throw error;session=data.session;isDemo=false;showShell();toast('Signed in. Cloud sync is on.');
      }
    }catch(error){toast(error.message||'Authentication failed.','error');}
    finally{btn.disabled=false;btn.innerHTML=authIsSignup?'Create account <span class="button-arrow">↗</span>':'Sign in <span class="button-arrow">↗</span>';}
  }
  async function signOut(){
    if(isLive()){try{await supa.auth.signOut();}catch(error){toast(error.message,'error');return;}}
    session=null;isDemo=false;localStorage.removeItem('lodha_inspiro_demo');selectedNotebook=null;selectedChat=null;showAuth();toast('Signed out.');
  }
  function navigate(page){
    if(!page)return;currentPage=page;selectedNotebook=null;closeMobileSidebar();
    $$('.nav-item').forEach(item=>item.classList.toggle('active',item.dataset.page===page));
    const label=$(`.nav-item[data-page="${page}"] .nav-label`)?.textContent||'Overview';$('#breadcrumb-current').textContent=label;
    renderPage();
  }
  function toggleMobileSidebar(){$('#sidebar').classList.add('mobile-open');$('#mobile-scrim').classList.add('visible');}
  function closeMobileSidebar(){$('#sidebar').classList.remove('mobile-open');$('#mobile-scrim').classList.remove('visible');}
  function handleGlobalKeys(event){
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}
    if(event.key==='Escape'){closeSearch();closeModal();closeMobileSidebar();}
  }
  function openSearch(){$('#search-overlay').classList.remove('hidden');$('#global-search-input').value='';renderSearchResults();setTimeout(()=>$('#global-search-input').focus(),20);}
  function closeSearch(){$('#search-overlay').classList.add('hidden');}
  const SEARCH_PAGES=[['overview','Overview','layout-dashboard'],['ai','Inspiro AI','sparkles'],['notebooks','Notebooks','book-open'],['classwork','Classwork','graduation-cap'],['files','File Manager','folder'],['messages','Messages','messages-square'],['announcements','Announcements','megaphone'],['settings','Settings','settings']];
  function renderSearchResults(){
    const q=$('#global-search-input').value.trim().toLowerCase();let items=SEARCH_PAGES.filter(x=>!q||x[1].toLowerCase().includes(q));
    const notebookMatches=(local.notebooks||[]).filter(n=>!q||n.title.toLowerCase().includes(q)).slice(0,5).map(n=>({title:n.title,sub:'Notebook',icon:'book-open',action:`open-notebook`,id:n.id}));
    const fileMatches=(local.files||[]).filter(f=>!q||f.name.toLowerCase().includes(q)).slice(0,5).map(f=>({title:f.name,sub:'File',icon:'file-text',action:'file-download',id:f.id}));
    $('#search-results').innerHTML=[...items.map(x=>`<div class="search-result" data-action="search-page" data-page="${x[0]}"><span class="item-icon">${icon(x[2])}</span><span>${esc(x[1])}</span></div>`),...notebookMatches.map(x=>`<div class="search-result" data-action="${x.action}" data-id="${esc(x.id)}"><span class="item-icon">${icon(x.icon)}</span><span>${esc(x.title)} <small class="muted">· ${x.sub}</small></span></div>`),...fileMatches.map(x=>`<div class="search-result" data-action="${x.action}" data-id="${esc(x.id)}"><span class="item-icon">${icon(x.icon)}</span><span>${esc(x.title)} <small class="muted">· ${x.sub}</small></span></div>`)].join('')||'<div class="empty-state"><p>No results found.</p></div>';
  }

  async function renderPage(){
    const root=$('#page-content');root.innerHTML=`<section class="page-loading">${supabaseLoader()}<span>Loading workspace</span></section>`;
    try{
      switch(currentPage){case'overview':await renderOverview(root);break;case'ai':renderAiPage(root);break;case'notebooks':await renderNotebooks(root);break;case'classwork':await renderClasswork(root);break;case'files':await renderFiles(root);break;case'messages':await renderMessages(root);break;case'announcements':await renderAnnouncements(root);break;case'settings':renderSettings(root);break;default:await renderOverview(root);}
    }catch(error){console.error(error);root.innerHTML=`<div class="page-wrap"><div class="page-heading"><div><h1>Something needs attention</h1><p>${esc(error.message||'The page could not load.')}</p></div><button class="button button-secondary" data-action="refresh-page">${icon('refresh')} Retry</button></div></div>`;}
  }

  function pageHeading(title,description,actionHtml=''){
    return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(description)}</p></div><div class="heading-actions">${actionHtml}</div></div>`;
  }
  function btn(label,action,opts={}){
    const cls=opts.class||'button button-secondary';const ic=opts.icon?icon(opts.icon):'';return `<button class="${cls}" data-action="${action}" ${opts.id?`id="${opts.id}"`:''} ${opts.disabled?'disabled':''}>${ic}${esc(label)}</button>`;
  }
  function emptyState(iconName,title,body,buttonText='',action=''){
    return `<div class="empty-state"><div class="empty-state-icon">${icon(iconName)}</div><h3>${esc(title)}</h3><p>${esc(body)}</p>${buttonText?`<button class="button button-primary" data-action="${action}">${icon('plus')}${esc(buttonText)}</button>`:''}</div>`;
  }
  function showHelp(){
    modal('Workspace help',`<div class="form-stack"><p class="muted">Lodha Inspiro brings your study tools together in one browser workspace.</p><div class="project-info-list"><div class="project-info-row"><span>Cloud data</span><strong>Supabase Auth + Database + Storage</strong></div><div class="project-info-row"><span>AI provider</span><strong>Groq API (your key required)</strong></div><div class="project-info-row"><span>Offline demo</span><strong>Browser local storage</strong></div></div><p class="tiny muted">The Supabase publishable key is safe to expose in a client app only when database policies protect private rows. Never add a service_role key here.</p></div>`,{footer:`<button class="button button-primary" data-action="close-modal">Got it</button>`});
  }

  async function countRows(table, localCount){
    if(!isLive())return localCount;
    try{const {count,error}=await supa.from(table).select('*',{count:'exact',head:true});if(error)throw error;return count??0;}catch{return null;}
  }
  async function renderOverview(root){
    const [notebooks,files,chats,announcements]=await Promise.all([
      countRows('notebooks',local.notebooks.length),countRows('file_manager_files',local.files.length),countRows('chats',local.chats.length),countRows('announcements',local.announcements.length)
    ]);
    const value=v=>v===null?'—':String(v);
    const recent=[...(local.notebooks||[]).slice(0,2).map(n=>({title:`Notebook · ${n.title}`,date:n.created_at,what:'Study space'})),...(local.files||[]).slice(0,2).map(f=>({title:`File · ${f.name}`,date:f.created_at,what:'File Manager'})),...(local.announcements||[]).slice(0,2).map(a=>({title:`Announcement · ${a.title}`,date:a.created_at,what:'School updates'}))].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
    root.innerHTML=`<div class="page-wrap">
      <section class="welcome-banner">
        <div class="welcome-brand"><img src="assets/brand/supabase-logo.svg" alt="Supabase"><span class="welcome-kicker">LOdha INSPIRO · STUDENT SPACE</span></div>
        <div class="welcome-copy"><div class="eyebrow">YOUR LEARNING SPACE</div><h1>Welcome back, ${esc(userName())}</h1><p>Everything you need to learn, organise your work and keep creating.</p></div>
        <div class="welcome-version">v2.2.6</div>
      </section>
      <div class="grid grid-4 overview-metrics" style="margin-bottom:16px">
        <div class="panel metric-card"><div class="metric-top"><span>Notebooks</span><span class="metric-icon">${icon('book-open')}</span></div><div class="metric-value">${value(notebooks)}</div><div class="metric-foot">Your notes and study sources</div></div>
        <div class="panel metric-card"><div class="metric-top"><span>My files</span><span class="metric-icon">${icon('folder')}</span></div><div class="metric-value">${value(files)}</div><div class="metric-foot">Your saved documents</div></div>
        <div class="panel metric-card"><div class="metric-top"><span>Conversations</span><span class="metric-icon">${icon('messages-square')}</span></div><div class="metric-value">${value(chats)}</div><div class="metric-foot">Chats with your school community</div></div>
        <div class="panel metric-card"><div class="metric-top"><span>Announcements</span><span class="metric-icon">${icon('megaphone')}</span></div><div class="metric-value">${value(announcements)}</div><div class="metric-foot">School updates and notices</div></div>
      </div>
      <div class="grid overview-grid overview-student-grid">
        <div class="grid" style="gap:15px">
          <section class="panel"><div class="panel-header"><div><div class="panel-title">Pick up where you left off</div><div class="panel-subtitle">Jump straight into your learning tools</div></div><span class="badge success">READY TO GO</span></div>
            <div class="grid grid-2 quick-action-grid">
              <button class="quick-action-card" data-action="navigate-page" data-page="ai"><span class="item-icon">${icon('sparkles')}</span><span class="quick-action-copy"><strong>Ask Inspiro AI</strong><span>Explore ideas and understand topics</span></span><span class="quick-action-arrow">↗</span></button>
              <button class="quick-action-card" data-action="navigate-page" data-page="notebooks"><span class="item-icon">${icon('book-open')}</span><span class="quick-action-copy"><strong>Open notebooks</strong><span>Learn from your own sources</span></span><span class="quick-action-arrow">↗</span></button>
              <button class="quick-action-card" data-action="navigate-page" data-page="classwork"><span class="item-icon">${icon('graduation-cap')}</span><span class="quick-action-copy"><strong>View classwork</strong><span>Assignments and submissions</span></span><span class="quick-action-arrow">↗</span></button>
              <button class="quick-action-card" data-action="navigate-page" data-page="files"><span class="item-icon">${icon('folder')}</span><span class="quick-action-copy"><strong>Manage files</strong><span>Keep school work organised</span></span><span class="quick-action-arrow">↗</span></button>
            </div>
          </section>
          <section class="panel"><div class="panel-header"><div><div class="panel-title">Your study toolkit</div><div class="panel-subtitle">A little space for every kind of school work</div></div></div><div class="study-tool-list">
            <button class="study-tool" data-action="navigate-page" data-page="notebooks"><span class="study-tool-icon green">${icon('book-mark')}</span><span><strong>Notebooks</strong><small>Collect sources, notes and explanations</small></span><span class="quick-action-arrow">↗</span></button>
            <button class="study-tool" data-action="navigate-page" data-page="classwork"><span class="study-tool-icon blue">${icon('list-checks')}</span><span><strong>Classwork</strong><small>Keep track of assignments and due dates</small></span><span class="quick-action-arrow">↗</span></button>
            <button class="study-tool" data-action="navigate-page" data-page="messages"><span class="study-tool-icon violet">${icon('messages-square')}</span><span><strong>Messages</strong><small>Stay in touch with classmates and teachers</small></span><span class="quick-action-arrow">↗</span></button>
          </div></section>
        </div>
        <div class="grid overview-side-stack" style="gap:15px;align-content:start">
          <section class="panel"><div class="panel-header"><div><div class="panel-title">Recent activity</div><div class="panel-subtitle">Your latest workspace updates</div></div><button class="icon-action" data-action="refresh-page" title="Refresh">${icon('refresh')}</button></div><div class="panel-body" id="recent-activity">${recent.length?recent.map(a=>`<div class="activity-line"><span class="activity-marker"></span><div class="activity-copy"><strong>${esc(a.title)}</strong><time>${esc(a.what)} · ${fmtTime(a.date)}</time></div></div>`).join(''):'<div class="muted tiny">Your recent work will show up here.</div>'}</div></section>
          <section class="ai-home-card"><div class="ai-home-orb">${icon('sparkles')}</div><div><span class="eyebrow">YOUR STUDY COMPANION</span><h3>Need a hand?</h3><p>Ask Inspiro AI to explain a tricky topic, help plan revision or brainstorm an idea.</p><button class="button button-primary button-small" data-action="navigate-page" data-page="ai">Open Inspiro AI ${icon('arrow-up-right')}</button></div></section>
          <section class="profile-mini-card"><div class="profile-mini-avatar" id="overview-profile-avatar">${prefs.profilePhotoDataUrl?`<img src="${esc(prefs.profilePhotoDataUrl)}" alt="">`:esc(initials(userName()))}</div><div class="profile-mini-copy"><strong>${esc(userName())}</strong><span>${esc(userEmail())}</span></div><button class="button button-secondary button-small" data-action="navigate-settings">Edit profile</button></section>
        </div>
      </div>
    </div>`;
  }

  function renderAiPage(root){
    const messages=local.aiMessages||[];
    root.innerHTML=`<div class="page-wrap">${pageHeading('Inspiro AI','A general-purpose learning assistant for explanations, brainstorming, revision and quick questions.',`<button class="button button-secondary" data-action="clear-ai-chat">${icon('trash')} Clear chat</button><button class="button button-primary" data-action="open-ai-key">${icon('key')} Configure AI</button>`)}
      <div class="ai-layout"><section class="panel ai-chat-panel"><div class="ai-chat-header"><div class="ai-chat-title"><div class="ai-orb">${icon('sparkles')}</div><div><strong>Inspiro AI</strong><span>${prefs.groqKey?'Groq connected · '+esc(CONFIG.groqModel):'Waiting for your Groq API key'}</span></div></div><span class="badge ${prefs.groqKey?'success':'warning'}"><span class="dot"></span>${prefs.groqKey?'READY':'SETUP REQUIRED'}</span></div>
        <div class="ai-chat-messages" id="ai-messages">${messages.map(renderAiMessage).join('')}</div>
        <div class="ai-composer"><div class="composer-box"><textarea id="ai-input" placeholder="Ask anything about your studies, a concept, or an idea…" rows="2"></textarea><div class="composer-toolbar"><span class="composer-hint">Enter to send · Ctrl + Enter for a new line</span><div class="composer-tools"><button class="icon-button" data-action="open-ai-key" title="AI settings">${icon('settings')}</button><button class="button button-primary button-small" id="ai-send" data-action="send-ai">${icon('send')} Send</button></div></div></div><div class="tiny muted" style="margin:7px 2px 0">AI can make mistakes. Check important facts against your class material.</div></div>
      </section><aside class="ai-side-panel"><section class="panel"><div class="panel-header"><div><div class="panel-title">Try asking</div><div class="panel-subtitle">A few useful starting points</div></div></div><div class="panel-body" style="display:grid;gap:8px">${[['Explain a difficult topic','Make a concept simple and clear.'],['Build a revision plan','Organise my study time.'],['Quiz me','Create a short practice quiz.'],['Brainstorm a project','Help me plan a useful project.']].map(([t,s])=>`<button class="suggestion" data-action="use-ai-prompt" data-prompt="${esc(t)}">${esc(t)}<span>${esc(s)}</span></button>`).join('')}</div></section><div class="ai-notice"><strong>Privacy note</strong><br>Your Groq key is stored in this browser only and requests go from this page to Groq. For a public deployment, proxy AI requests through a server or Supabase Edge Function.</div><section class="panel"><div class="panel-body"><div class="panel-title">Current model</div><div class="mono tiny" style="margin-top:8px;color:var(--brand)">${esc(CONFIG.groqModel||'openai/gpt-oss-120b')}</div><div class="divider"></div><div class="tiny muted">Use the Settings page to add or change your API key. The app does not include a private key.</div></div></section></aside></div></div>`;
    $('#ai-messages',root).scrollTop=$('#ai-messages',root).scrollHeight;
  }
  function renderAiMessage(message){
    const isUser=message.role==='user';const content=esc(message.content||'').replace(/```([\s\S]*?)```/g,'<pre>$1</pre>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
    const userAvatar=isUser&&prefs.profilePhotoDataUrl?`<img src="${esc(prefs.profilePhotoDataUrl)}" alt="">`:isUser?initials(userName()):'AI';
    return `<div class="chat-message ${isUser?'user':''}"><div class="message-avatar ${isUser&&prefs.profilePhotoDataUrl?'has-photo':''}">${userAvatar}</div><div class="message-body"><div class="message-meta"><strong>${isUser?'You':'Inspiro AI'}</strong><span>${fmtTime(message.created_at||nowIso())}</span></div><div class="message-bubble">${content}</div></div></div>`;
  }
  async function sendGeneralAi(text){
    const prompt=text.trim();if(!prompt)return;
    local.aiMessages=local.aiMessages||[];local.aiMessages.push({role:'user',content:prompt,created_at:nowIso()});saveLocal();renderAiPage($('#page-content'));
    if(!prefs.groqKey){toast('Add your Groq API key in Settings to enable live answers.','error');return;}
    const messages=[{role:'system',content:'You are Inspiro AI, a friendly and accurate student learning assistant. Explain clearly, use age-appropriate language, show steps for academic problems, and say when you are uncertain.'},...local.aiMessages.slice(-9).map(m=>({role:m.role,content:m.content}))];
    const holder=document.createElement('div');holder.className='chat-message';holder.id='ai-thinking';holder.innerHTML=`<div class="message-avatar">AI</div><div class="message-body"><div class="message-meta"><strong>Inspiro AI</strong><span>Thinking…</span></div><div class="message-bubble">${supabaseLoader('supabase-loader-inline')} Preparing an answer</div></div>`;$('#ai-messages').append(holder);$('#ai-messages').scrollTop=$('#ai-messages').scrollHeight;
    try{
      const response=await callGroq(messages);const content=response||'I could not generate a response. Try rephrasing your question.';
      local.aiMessages.push({role:'assistant',content,created_at:nowIso()});saveLocal();
    }catch(error){local.aiMessages.push({role:'assistant',content:`I couldn't reach Groq: ${error.message||'request failed'}. Check the key and try again.`,created_at:nowIso(),error:true});saveLocal();}
    renderAiPage($('#page-content'));
  }
  async function callGroq(messages,{temperature=.3,maxTokens=1200}={}){
    if(!prefs.groqKey)throw new Error('Groq API key is missing.');
    const response=await fetch(CONFIG.groqEndpoint||'https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${prefs.groqKey}`},body:JSON.stringify({model:CONFIG.groqModel||'openai/gpt-oss-120b',messages,temperature,max_completion_tokens:maxTokens})});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data?.error?.message||`Groq returned HTTP ${response.status}`);
    let content=data?.choices?.[0]?.message?.content;if(Array.isArray(content))content=content.map(x=>x.text||'').join('\n');if(!content)throw new Error('The AI provider returned an empty answer.');return String(content);
  }

  async function fetchNotebooks(){
    if(!isLive())return local.notebooks||[];
    const {data,error}=await supa.from('notebooks').select('*').eq('owner_id',userId()).order('created_at',{ascending:false});if(error)throw error;return data||[];
  }
  async function renderNotebooks(root){
    if(selectedNotebook){await renderNotebookDetail(root,selectedNotebook);return;}
    let rows=[],loadError='';try{rows=await fetchNotebooks();}catch(error){loadError=error.message;rows=[];}
    if(!isLive()&&rows.length===0)rows=local.notebooks||[];
    root.innerHTML=`<div class="page-wrap">${pageHeading('Notebooks','Create focused study spaces, add your notes and ask questions grounded in your own sources.',`<button class="button button-primary" data-action="create-notebook">${icon('plus')} New notebook</button>`)}
      ${loadError?`<div class="key-warning" style="margin-bottom:14px">The notebook tables could not be read: ${esc(loadError)}. Check that <span class="mono">supabase_notebooks_schema.sql</span> has been run in your Supabase SQL Editor.</div>`:''}
      <div class="toolbar"><span class="badge">${rows.length} NOTEBOOK${rows.length===1?'':'S'}</span><span class="tiny muted">Private to your signed-in account when connected to Supabase.</span></div>
      <div class="grid notebook-grid">${rows.map(n=>`<article class="panel notebook-card" data-action="open-notebook" data-id="${esc(n.id)}"><div class="notebook-card-top"><div class="notebook-icon">${icon('book-open')}</div><button class="icon-action" title="Notebook actions" data-action="notebook-menu" data-id="${esc(n.id)}">${icon('more-horizontal')}</button></div><h3>${esc(n.title)}</h3><p>${esc(n.summary||'Add source material and start asking questions.')}</p><div class="notebook-card-foot"><span>Created ${fmtDate(n.created_at)}</span><span>Open ↗</span></div></article>`).join('')}</div>
      ${rows.length===0?emptyState('book-open','No notebooks yet','Create your first notebook, add text or files, then ask Inspiro AI questions using only those sources.','Create notebook','create-notebook'):''}
      <div class="tiny muted" style="margin-top:17px">Supported notebook source formats: TXT, Markdown and text-based PDF. A scanned PDF needs OCR before its text can be used.</div>
    </div>`;
  }
  async function createNotebook(title,summary=''){
    const clean=title.trim();if(!clean)throw new Error('Enter a notebook name.');
    if(isLive()){
      const {data,error}=await supa.from('notebooks').insert({title:clean,summary:summary.trim()||null,owner_id:userId()}).select().single();if(error)throw error;
      selectedNotebook=data.id;
    }else{
      const n={id:uid(),title:clean,summary:summary.trim(),created_at:nowIso()};local.notebooks.unshift(n);local.sources[n.id]=[];local.notebookMessages[n.id]=[];local.notes[n.id]=[];saveLocal();selectedNotebook=n.id;
    }
    notebookTab='chat';await renderPage();toast('Notebook created.');
  }
  async function deleteNotebook(id){
    if(!confirm('Delete this notebook and all of its sources, chats and notes?'))return;
    try{
      if(isLive()){const {error}=await supa.from('notebooks').delete().eq('id',id);if(error)throw error;}
      else{local.notebooks=local.notebooks.filter(n=>n.id!==id);delete local.sources[id];delete local.notebookMessages[id];delete local.notes[id];saveLocal();}
      selectedNotebook=null;await renderPage();toast('Notebook deleted.');
    }catch(error){toast(error.message,'error');}
  }
  function getLocalNotebook(id){return local.notebooks.find(n=>n.id===id);}
  async function getNotebookData(id){
    if(!isLive())return {notebook:getLocalNotebook(id),sources:local.sources[id]||[],messages:local.notebookMessages[id]||[],notes:local.notes[id]||[]};
    const [nb,src,msg,notes]=await Promise.all([
      supa.from('notebooks').select('*').eq('id',id).single(),
      supa.from('notebook_sources').select('*').eq('notebook_id',id).order('created_at',{ascending:true}),
      supa.from('notebook_messages').select('*').eq('notebook_id',id).order('created_at',{ascending:true}),
      supa.from('notebook_notes').select('*').eq('notebook_id',id).order('updated_at',{ascending:false})
    ]);
    for(const item of [nb,src,msg,notes])if(item.error)throw item.error;
    return {notebook:nb.data,sources:src.data||[],messages:msg.data||[],notes:notes.data||[]};
  }
  async function renderNotebookDetail(root,id){
    let data;try{data=await getNotebookData(id);}catch(error){root.innerHTML=`<div class="page-wrap">${pageHeading('Notebook unavailable',error.message,`<button class="button button-secondary" data-action="back-notebooks">${icon('arrow-left')} Back</button>`)}<div class="key-warning">Confirm the notebook database schema is installed and your user is signed in.</div></div>`;return;}
    if(!data.notebook){selectedNotebook=null;await renderNotebooks(root);return;}
    const {notebook,sources,messages,notes}=data;
    root.innerHTML=`<div class="page-wrap">
      <div class="notebook-detail-head"><button class="back-button" data-action="back-notebooks">${icon('arrow-left')} Notebooks</button><div style="min-width:0;flex:1"><div class="eyebrow">STUDY WORKSPACE</div><h1 style="font:700 19px Manrope;margin:4px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(notebook.title)}</h1></div><div class="heading-actions"><button class="button button-secondary button-small" data-action="notebook-summary" data-id="${esc(id)}">${icon('sparkles')} Summarise</button><button class="button button-secondary button-small" data-action="save-last-answer" data-id="${esc(id)}">${icon('book-mark')} Save answer</button><button class="icon-button" title="Delete notebook" data-action="delete-notebook" data-id="${esc(id)}">${icon('trash')}</button></div></div>
      <div class="notebook-workspace">
        <section class="panel notebook-sources"><div class="panel-header"><div><div class="panel-title">Sources <span class="muted">(${sources.length})</span></div><div class="panel-subtitle">Your notebook knowledge</div></div><button class="icon-button" title="Add source" data-action="add-source">${icon('plus')}</button></div><div class="panel-body" style="padding:0;overflow:auto">${sources.map(s=>`<div class="source-row"><div class="item-icon">${icon(s.mime_type==='application/pdf'?'file':'file-text')}</div><div class="list-row-main"><div class="list-row-title" title="${esc(s.title)}">${esc(s.title)}</div><div class="list-row-sub">${esc((s.mime_type||'text/plain').replace('application/',''))}</div></div><button class="icon-action" title="Remove source" data-action="delete-source" data-id="${esc(s.id)}">${icon('x')}</button></div>`).join('')||`<div style="padding:20px 12px;text-align:center;color:var(--muted);font-size:10px">No sources added yet.</div>`}</div><div class="panel-body" style="border-top:1px solid var(--line)"><button class="button button-secondary button-small" style="width:100%" data-action="add-source">${icon('file-plus')} Add sources</button></div></section>
        <section class="panel notebook-center"><div class="notebook-tabs"><button class="notebook-tab ${notebookTab==='chat'?'active':''}" data-action="notebook-tab" data-tab="chat">Ask AI</button><button class="notebook-tab ${notebookTab==='notes'?'active':''}" data-action="notebook-tab" data-tab="notes">Notes (${notes.length})</button></div>
          ${notebookTab==='chat'?`<div class="ai-chat-messages" id="notebook-chat-messages">${messages.map(m=>renderNotebookMessage(m)).join('')||`<div class="empty-state"><div class="empty-state-icon">${icon('sparkles')}</div><h3>Ask about your sources</h3><p>Answers are grounded in the material you have added to this notebook.</p></div>`}</div><div class="ai-composer"><div class="composer-box"><textarea id="notebook-question" placeholder="Ask a question about your sources…" rows="2"></textarea><div class="composer-toolbar"><span class="composer-hint">${sources.length} source${sources.length===1?'':'s'} available · Ctrl + Enter to send</span><div class="composer-tools"><button class="button button-primary button-small" data-action="ask-notebook" data-id="${esc(id)}">${icon('send')} Ask AI</button></div></div></div></div>`:
          `<div class="panel-body" style="overflow:auto;flex:1"><div class="toolbar"><span class="tiny muted">Notes are saved to this notebook.</span><button class="button button-secondary button-small" data-action="create-note">${icon('plus')} New note</button></div>${notes.map(n=>`<div class="list-row"><div class="item-icon">${icon('file-text')}</div><div class="list-row-main"><div class="list-row-title">${esc(n.title)}</div><div class="list-row-sub">Updated ${fmtDate(n.updated_at||n.created_at)}</div></div><button class="icon-action" title="Edit note" data-action="edit-note" data-id="${esc(n.id)}">${icon('edit')}</button><button class="icon-action" title="Delete note" data-action="delete-note" data-id="${esc(n.id)}">${icon('trash')}</button></div>`).join('')||emptyState('file-text','No saved notes','Save a useful answer or create a note of your own.','Create note','create-note')}</div>`}
        </section>
      </div>
    </div>`;
    const chat=$('#notebook-chat-messages');if(chat)chat.scrollTop=chat.scrollHeight;
  }
  function renderNotebookMessage(message){
    const user=message.is_user===true;const body=esc(message.text||'').replace(/```([\s\S]*?)```/g,'<pre>$1</pre>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
    return `<div class="chat-message ${user?'user':''}"><div class="message-avatar">${user?initials(userName()):'AI'}</div><div class="message-body"><div class="message-meta"><strong>${user?'You':'Notebook AI'}</strong><span>${fmtTime(message.created_at||nowIso())}</span></div><div class="message-bubble">${body}</div></div></div>`;
  }
  async function addNotebookSource(notebookId,{title,textContent,mimeType='text/plain',base64Data=null}){
    const row={notebook_id:notebookId,title,mime_type:mimeType,text_content:textContent||null,base64_data:base64Data};
    if(isLive()){
      const {error}=await supa.from('notebook_sources').insert(row);if(error)throw error;
    }else{
      const source={id:uid(),...row,created_at:nowIso()};local.sources[notebookId]=local.sources[notebookId]||[];local.sources[notebookId].push(source);saveLocal();
    }
    toast('Source added to notebook.');await renderPage();
  }
  async function extractPdfText(file){
    if(!window.pdfjsLib){
      await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';script.onload=resolve;script.onerror=()=>reject(new Error('Could not load the PDF text reader.'));document.head.append(script);});
    }
    const pdfjs=window.pdfjsLib;pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let text='';
    for(let pageNo=1;pageNo<=pdf.numPages;pageNo++){const page=await pdf.getPage(pageNo);const content=await page.getTextContent();text+=content.items.map(x=>x.str).join(' ')+'\n';}
    if(!text.trim())throw new Error('This PDF has no selectable text. Scanned PDFs need OCR before notebook use.');return text.slice(0,80000);
  }
  async function addSourceFile(notebookId,file){
    const ext=file.name.split('.').pop().toLowerCase();if(!['txt','md','pdf'].includes(ext))throw new Error('Notebook sources support TXT, MD and text-based PDF files.');if(file.size>10*1024*1024)throw new Error('Keep notebook source files under 10 MB.');
    let textContent='',base64Data=null,mimeType=file.type|| (ext==='md'?'text/markdown':ext==='pdf'?'application/pdf':'text/plain');
    if(ext==='pdf')textContent=await extractPdfText(file);else textContent=(await file.text()).slice(0,80000);
    await addNotebookSource(notebookId,{title:file.name,textContent,mimeType,base64Data});
  }
  async function removeSource(id){
    if(!confirm('Remove this source from the notebook?'))return;
    try{if(isLive()){const {error}=await supa.from('notebook_sources').delete().eq('id',id);if(error)throw error;}else{local.sources[selectedNotebook]=(local.sources[selectedNotebook]||[]).filter(s=>s.id!==id);saveLocal();}await renderPage();toast('Source removed.');}catch(error){toast(error.message,'error');}
  }
  async function askNotebook(notebookId,question){
    const prompt=question.trim();if(!prompt)return;let data;try{data=await getNotebookData(notebookId);}catch(error){toast(error.message,'error');return;}
    if(!data.sources.length){toast('Add at least one source before asking notebook AI.','error');return;}
    const context=data.sources.map(s=>`SOURCE: ${s.title}\n${s.text_content||''}`).join('\n\n').slice(0,18000);
    const userMessage={is_user:true,text:prompt,created_at:nowIso()};
    if(isLive()){const {error}=await supa.from('notebook_messages').insert({notebook_id:notebookId,...userMessage});if(error){toast(error.message,'error');return;}}
    else{local.notebookMessages[notebookId]=local.notebookMessages[notebookId]||[];local.notebookMessages[notebookId].push({...userMessage,id:uid()});saveLocal();}
    notebookTab='chat';await renderPage();
    if(!prefs.groqKey){toast('Add a Groq API key in Settings to get a source-grounded answer.','error');return;}
    try{
      const response=await callGroq([{role:'system',content:`You are Notebook AI. Answer only from the supplied source material. When possible mention the source title. If the answer is not supported by the sources, clearly say that the sources do not contain enough information. Do not invent facts.\n\nSOURCE MATERIAL:\n${context}`},{role:'user',content:prompt}],{temperature:.1,maxTokens:1300});
      const assistant={is_user:false,text:response,created_at:nowIso()};
      if(isLive()){const {error}=await supa.from('notebook_messages').insert({notebook_id:notebookId,...assistant});if(error)throw error;}
      else{local.notebookMessages[notebookId].push({...assistant,id:uid()});saveLocal();}
      await renderPage();
    }catch(error){const text=`I couldn't complete the AI request: ${error.message}`;if(isLive()){await supa.from('notebook_messages').insert({notebook_id:notebookId,is_user:false,text});}else{local.notebookMessages[notebookId].push({id:uid(),is_user:false,text,created_at:nowIso()});saveLocal();}await renderPage();}
  }
  async function summarizeNotebook(id){
    try{const data=await getNotebookData(id);if(!data.sources.length){toast('Add sources before generating a summary.','error');return;}if(!prefs.groqKey){openAiKeyModal();return;}
      const context=data.sources.map(s=>`${s.title}\n${s.text_content||''}`).join('\n\n').slice(0,18000);const summary=await callGroq([{role:'system',content:'Create a clear study summary using only the source text. Use headings and concise bullet points. Do not add outside facts.'},{role:'user',content:`Summarise these notebook sources:\n${context}`}],{maxTokens:1100,temperature:.2});
      const note={notebook_id:id,title:'AI source summary',content:summary};if(isLive()){const {error}=await supa.from('notebook_notes').insert(note);if(error)throw error;}else{local.notes[id]=local.notes[id]||[];local.notes[id].unshift({id:uid(),...note,created_at:nowIso(),updated_at:nowIso()});saveLocal();}notebookTab='notes';await renderPage();toast('Summary saved to Notes.');
    }catch(error){toast(error.message,'error');}
  }
  async function createOrUpdateNote({id,title,content}){
    const row={title:title.trim()||'Untitled note',content};
    if(isLive()){
      if(id){const {error}=await supa.from('notebook_notes').update({...row,updated_at:nowIso()}).eq('id',id);if(error)throw error;}
      else{const {error}=await supa.from('notebook_notes').insert({notebook_id:selectedNotebook,...row});if(error)throw error;}
    }else{
      local.notes[selectedNotebook]=local.notes[selectedNotebook]||[];
      if(id){const note=local.notes[selectedNotebook].find(n=>n.id===id);if(note)Object.assign(note,row,{updated_at:nowIso()});}
      else local.notes[selectedNotebook].unshift({id:uid(),notebook_id:selectedNotebook,...row,created_at:nowIso(),updated_at:nowIso()});saveLocal();
    }
    notebookTab='notes';await renderPage();toast(id?'Note updated.':'Note saved.');
  }
  async function deleteNote(id){if(!confirm('Delete this note?'))return;try{if(isLive()){const {error}=await supa.from('notebook_notes').delete().eq('id',id);if(error)throw error;}else{local.notes[selectedNotebook]=local.notes[selectedNotebook].filter(n=>n.id!==id);saveLocal();}await renderPage();toast('Note deleted.');}catch(error){toast(error.message,'error');}}
  async function saveLastAnswer(id){
    try{const data=await getNotebookData(id);const answer=[...data.messages].reverse().find(m=>m.is_user===false);if(!answer){toast('There is no AI answer to save yet.','error');return;}await createOrUpdateNote({title:'Saved AI answer',content:answer.text});}catch(error){toast(error.message,'error');}
  }

  async function renderClasswork(root){
    let courses=local.courses||[],assignments=local.assignments||[],errorText='';
    if(isLive()){
      try{const c=await supa.from('classroom_courses').select('*').order('created_at',{ascending:false});if(c.error)throw c.error;courses=c.data||[];if(courses.length){const a=await supa.from('classroom_assignments').select('*').in('course_id',courses.map(x=>x.id)).order('due_at',{ascending:true});if(a.error)throw a.error;assignments=a.data||[];}else assignments=[];}
      catch(error){errorText=error.message;}
    }
    const courseName=id=>courses.find(c=>c.id===id)?.name||'Classwork';
    const sorted=[...assignments].sort((a,b)=>new Date(a.due_at||'2100-01-01')-new Date(b.due_at||'2100-01-01'));
    root.innerHTML=`<div class="page-wrap">${pageHeading('Classwork','Keep track of class assignments, due dates and your submissions.',`<button class="button button-secondary" data-action="refresh-page">${icon('refresh')} Refresh</button>`)}
      ${errorText?`<div class="key-warning" style="margin-bottom:14px">Could not load cloud classwork: ${esc(errorText)}. Run the supplied <span class="mono">supabase_classroom_schema.sql</span> and make sure your account can read courses.</div>`:''}
      <div class="grid classwork-grid"><section class="panel"><div class="panel-header"><div><div class="panel-title">Assignments</div><div class="panel-subtitle">${sorted.length} task${sorted.length===1?'':'s'} across your subjects</div></div><span class="badge">${isLive()?'CLOUD DATA':'DEMO DATA'}</span></div>
        ${sorted.map(a=>{const due=a.due_at?new Date(a.due_at):null;const overdue=due&&due<new Date();const submitted=local.submissions.find(s=>s.assignment_id===a.id&&s.student_id===userId());return `<article class="assignment-card"><div class="assignment-mark">${icon('file-text')}</div><div class="assignment-copy"><strong>${esc(a.title)}</strong><p>${esc(a.description||'No additional instructions were provided.')}</p><div class="assignment-meta"><span>${esc(courseName(a.course_id))}</span><span>·</span><span>${icon('calendar')} Due ${fmtDate(a.due_at)}</span>${submitted?'<span class="badge success">SUBMITTED</span>':overdue?'<span class="badge danger">OVERDUE</span>':'<span class="badge info">OPEN</span>'}</div></div><button class="button button-secondary button-small assignment-action" data-action="submit-assignment" data-id="${esc(a.id)}">${submitted?'View / edit':'Open'}</button></article>`;}).join('')||emptyState('graduation-cap','No assignments found','Your teachers have not published assignments here yet. Try demo mode to preview the classwork workflow.','Try demo data','classwork-demo')}
      </section><aside class="grid" style="gap:13px;align-content:start"><section class="panel"><div class="panel-header"><div><div class="panel-title">My subjects</div><div class="panel-subtitle">Courses visible to your account</div></div></div><div class="panel-body" style="padding:0">${courses.map(c=>`<div class="list-row"><div class="item-icon">${icon('book')}</div><div class="list-row-main"><div class="list-row-title">${esc(c.name)}</div><div class="list-row-sub">${esc(c.section||'Subject')}</div></div></div>`).join('')||'<div class="muted tiny" style="padding:15px">No subjects linked yet.</div>'}</div></section>
      <section class="panel"><div class="panel-header"><div><div class="panel-title">Submission guide</div><div class="panel-subtitle">How classwork works</div></div></div><div class="panel-body"><div class="activity-line"><span class="activity-marker"></span><div class="activity-copy"><strong>Open an assignment</strong><time>Read the teacher's instructions and due date.</time></div></div><div class="activity-line"><span class="activity-marker"></span><div class="activity-copy"><strong>Write your response</strong><time>Use the response field to submit your work.</time></div></div><div class="activity-line"><span class="activity-marker"></span><div class="activity-copy"><strong>Update before the deadline</strong><time>You can edit your submission later.</time></div></div></div></section></aside></div></div>`;
  }
  async function saveSubmission(assignmentId,text){
    if(isLive()){
      const {error}=await supa.from('classroom_submissions').upsert({assignment_id:assignmentId,student_id:userId(),text,submitted_at:nowIso()},{onConflict:'assignment_id,student_id'});if(error)throw error;
    }else{
      const old=local.submissions.find(s=>s.assignment_id===assignmentId&&s.student_id===userId());if(old)Object.assign(old,{text,submitted_at:nowIso()});else local.submissions.push({id:uid(),assignment_id:assignmentId,student_id:userId(),text,submitted_at:nowIso()});saveLocal();
    }
    toast('Your classwork was submitted.');await renderPage();
  }
  async function getSubmission(assignmentId){
    if(!isLive())return local.submissions.find(s=>s.assignment_id===assignmentId&&s.student_id===userId());
    const {data,error}=await supa.from('classroom_submissions').select('*').eq('assignment_id',assignmentId).eq('student_id',userId()).maybeSingle();if(error)throw error;return data;
  }

  async function loadFiles(){
    if(!isLive())return local.files||[];
    const {data,error}=await supa.from('file_manager_files').select('*').order('created_at',{ascending:false});if(error)throw error;return data||[];
  }
  async function loadFolders(){
    if(!isLive())return local.folders||[];
    try{const {data,error}=await supa.from('file_manager_folders').select('*').order('name');if(error)throw error;return data||[];}catch(error){console.warn('Folder metadata not ready:',error.message);return [];}
  }
  async function renderFiles(root){
    let files=[],folders=[],errorText='';try{[files,folders]=await Promise.all([loadFiles(),loadFolders()]);}catch(error){errorText=error.message;files=[];}
    let selected=files.filter(f=>fileFilter==='all'||f.category===fileFilter).filter(f=>!fileSearch||f.name.toLowerCase().includes(fileSearch.toLowerCase()));
    if(currentFolder)selected=selected.filter(f=>f.folder_id===currentFolder);
    const categories=[['all','All files'],['school_work','School work'],['documents','Documents'],['images','Images'],['ai_work','AI work'],['notebook_notes','Notebook notes'],['personal','Personal']];
    root.innerHTML=`<div class="page-wrap">${pageHeading('File Manager','A single place for school work, notebook exports, AI files and your personal documents.',`<button class="button button-secondary" data-action="create-folder">${icon('folder-plus')} New folder</button><button class="button button-primary" data-action="choose-upload">${icon('upload')} Upload files</button>`)}
      ${errorText?`<div class="key-warning" style="margin-bottom:14px">The cloud File Manager could not load: ${esc(errorText)}. Check the <span class="mono">file_manager_files</span> table, private <span class="mono">file-manager</span> bucket and RLS policies.</div>`:''}
      <div class="file-manager-layout"><aside class="panel folder-nav"><div class="section-label" style="padding:7px 8px">CATEGORIES</div>${categories.map(([id,label])=>`<button class="folder-link ${fileFilter===id?'active':''}" data-action="file-filter" data-filter="${id}"><span>${icon(id==='all'?'folder':id==='images'?'image':id==='notebook_notes'?'book-open':'file-text')}</span><span>${label}</span><span class="folder-count">${id==='all'?files.length:files.filter(f=>f.category===id).length}</span></button>`).join('')}<div class="divider"></div><div class="section-label" style="padding:3px 8px">FOLDERS</div>${folders.map(f=>`<button class="folder-link ${currentFolder===f.id?'active':''}" data-action="open-folder" data-id="${esc(f.id)}"><span>${icon('folder')}</span><span>${esc(f.name)}</span></button>`).join('')}${currentFolder?`<button class="folder-link" data-action="root-folder">${icon('arrow-left')}<span>All folders / root</span></button>`:''}</aside>
      <section class="panel"><div class="panel-header"><div><div class="panel-title">${currentFolder?esc(folders.find(f=>f.id===currentFolder)?.name||'Folder'):categories.find(c=>c[0]===fileFilter)?.[1]||'All files'}</div><div class="panel-subtitle">${selected.length} file${selected.length===1?'':'s'} · private storage</div></div><div class="panel-head-actions"><input id="file-search" class="text-input" style="width:170px;min-height:30px;padding:6px 9px;font-size:10px" placeholder="Search files…" value="${esc(fileSearch)}"><button class="icon-button" data-action="refresh-page" title="Refresh">${icon('refresh')}</button></div></div>
       <div class="panel-body">${selected.length?`<div class="file-grid">${selected.map(f=>`<article class="file-card"><div class="file-card-head"><span class="file-type">${esc((f.extension||'FILE').toUpperCase())}</span><button class="icon-action" title="File actions" data-action="file-actions" data-id="${esc(f.id)}">${icon('more-horizontal')}</button></div><h4 title="${esc(f.name)}">${esc(f.name)}</h4><p>${fmtBytes(f.size_bytes)} · ${esc(f.category||'personal').replaceAll('_',' ')}</p><div class="file-card-foot"><span class="tiny muted">${fmtDate(f.created_at)}</span><div><button class="icon-action" title="Download" data-action="file-download" data-id="${esc(f.id)}">${icon('download')}</button><button class="icon-action" title="Rename" data-action="file-rename" data-id="${esc(f.id)}">${icon('edit')}</button><button class="icon-action" title="Delete" data-action="file-delete" data-id="${esc(f.id)}">${icon('trash')}</button></div></div></article>`).join('')}</div>`:emptyState('folder','No files in this view','Upload a document or image to start organising your work.','Upload files','choose-upload')}</div>
       <div class="panel-body" style="border-top:1px solid var(--line)"><label class="drop-zone" id="file-drop-zone" for="file-upload-input">${icon('cloud-upload')}<strong>Drop files here or browse</strong><span>PDF, TXT, MD, Office files, images, audio and video</span><input id="file-upload-input" type="file" multiple hidden></label></div>
      </section></div></div>`;
  }
  function categoryForFile(name){
    const lower=name.toLowerCase(),ext=lower.split('.').pop();if(/notebook|study note/.test(lower))return'notebook_notes';if(/prompt|assistant|ai_work/.test(lower))return'ai_work';if(/school|homework|assignment|classwork|exam|worksheet|project|circular|notice/.test(lower))return'school_work';if(['jpg','jpeg','png','gif','webp','svg'].includes(ext))return'images';if(['pdf','txt','md','doc','docx','xls','xlsx','ppt','pptx','csv'].includes(ext))return'documents';return'personal';
  }
  function safeFileName(name){return name.replace(/[^A-Za-z0-9._ -]/g,'_');}
  async function uploadFiles(files){
    if(!files?.length)return;let count=0;
    for(const file of files){
      try{
        if(isLive()){
          const extension=file.name.split('.').pop().toLowerCase();const path=`${userId()}/${currentFolder?`folders/${currentFolder}`:'root'}/${uid()}_${safeFileName(file.name)}`;
          const {error:uploadError}=await supa.storage.from('file-manager').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});if(uploadError)throw uploadError;
          const record={owner_id:userId(),name:file.name,storage_path:path,extension,mime_type:file.type||'application/octet-stream',size_bytes:file.size,category:categoryForFile(file.name),visibility:'personal',ai_supported:['txt','md'].includes(extension),content_text:null,metadata:{source_kind:'personal',import_source:'Browser upload'}};
          let insert=await supa.from('file_manager_files').insert({...record,folder_id:currentFolder});
          if(insert.error&&/folder_id|column/i.test(insert.error.message))insert=await supa.from('file_manager_files').insert(record);
          if(insert.error){await supa.storage.from('file-manager').remove([path]);throw insert.error;}
        }else{
          if(file.size>1400000)throw new Error('Demo storage supports files up to 1.4 MB. Connect Supabase for larger uploads.');
          const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read file.'));reader.readAsDataURL(file);});
          const extension=file.name.split('.').pop().toLowerCase();local.files.unshift({id:uid(),name:file.name,extension,mime_type:file.type||'application/octet-stream',size_bytes:file.size,category:categoryForFile(file.name),data_url:dataUrl,content:['txt','md','csv'].includes(extension)?await file.text():null,created_at:nowIso(),folder_id:currentFolder});saveLocal();
        }
        count++;
      }catch(error){toast(`${file.name}: ${error.message}`,'error');}
    }
    if(count){toast(`${count} file${count===1?'':'s'} uploaded.`);await renderPage();}
  }
  async function downloadFile(id){
    try{
      const f=(await loadFiles()).find(x=>x.id===id)||local.files.find(x=>x.id===id);if(!f)throw new Error('File not found.');
      let url;
      if(isLive()){
        const {data,error}=await supa.storage.from('file-manager').createSignedUrl(f.storage_path,60);if(error)throw error;url=data.signedUrl;
      }else if(f.data_url)url=f.data_url;else url=URL.createObjectURL(new Blob([f.content||''],{type:f.mime_type||'application/octet-stream'}));
      const a=document.createElement('a');a.href=url;a.download=f.name;a.target='_blank';document.body.append(a);a.click();a.remove();if(!isLive()&&!f.data_url)setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch(error){toast(error.message,'error');}
  }
  async function renameFile(id,newName){
    const trimmed=newName.trim();if(!trimmed)return;try{
      if(isLive()){
        const {data,error}=await supa.from('file_manager_files').select('*').eq('id',id).single();if(error)throw error;const segments=data.storage_path.split('/');const old=segments.pop();const token=old.includes('_')?old.split('_')[0]:uid();const path=[...segments,`${token}_${safeFileName(trimmed)}`].join('/');const move=await supa.storage.from('file-manager').move(data.storage_path,path);if(move.error)throw move.error;const update=await supa.from('file_manager_files').update({name:trimmed,storage_path:path}).eq('id',id);if(update.error){await supa.storage.from('file-manager').move(path,data.storage_path);throw update.error;}
      }else{const f=local.files.find(x=>x.id===id);if(f){f.name=trimmed;f.extension=trimmed.split('.').pop().toLowerCase();saveLocal();}}
      await renderPage();toast('File renamed.');
    }catch(error){toast(error.message,'error');}
  }
  async function deleteFile(id){
    if(!confirm('Delete this file permanently?'))return;try{
      if(isLive()){const {data,error}=await supa.from('file_manager_files').select('storage_path').eq('id',id).single();if(error)throw error;const rem=await supa.storage.from('file-manager').remove([data.storage_path]);if(rem.error)throw rem.error;const del=await supa.from('file_manager_files').delete().eq('id',id);if(del.error)throw del.error;}
      else{local.files=local.files.filter(f=>f.id!==id);saveLocal();}
      await renderPage();toast('File deleted.');
    }catch(error){toast(error.message,'error');}
  }
  async function createFolder(name){const clean=name.trim();if(!clean)throw new Error('Enter a folder name.');if(isLive()){const {error}=await supa.from('file_manager_folders').insert({owner_id:userId(),name:clean,parent_id:currentFolder});if(error)throw error;}else{local.folders.push({id:uid(),name:clean,parent_id:currentFolder,created_at:nowIso()});saveLocal();}await renderPage();toast('Folder created.');}

  let chatFilter='classmate';
  async function loadChats(){if(!isLive())return local.chats||[];const {data,error}=await supa.from('chats').select('*').order('created_at',{ascending:false});if(error)throw error;return data||[];}
  async function loadMessages(chatId){if(!isLive())return local.messages[chatId]||[];const {data,error}=await supa.from('messages').select('*').eq('chat_id',chatId).order('created_at',{ascending:true});if(error)throw error;return data||[];}
  async function renderMessages(root){
    let chats=[],errorText='';try{chats=await loadChats();}catch(error){errorText=error.message;chats=[];}
    if(!selectedChat||!chats.some(c=>c.id===selectedChat))selectedChat=chats.find(c=>c.chat_type===chatFilter)?.id||chats[0]?.id||null;
    const filtered=chats.filter(c=>c.chat_type===chatFilter);
    let active=chats.find(c=>c.id===selectedChat),messages=[];
    if(active){try{messages=await loadMessages(active.id);}catch(error){errorText=error.message;}}
    root.innerHTML=`<div class="page-wrap">${pageHeading('Messages','Stay in touch with classmates, teachers and study groups.',`<button class="button button-primary" data-action="create-chat">${icon('plus')} New conversation</button>`)}
      ${errorText?`<div class="key-warning" style="margin-bottom:12px">Messages could not load: ${esc(errorText)}. Verify the existing <span class="mono">chats</span> and <span class="mono">messages</span> tables and their participant RLS policies.</div>`:''}
      <section class="panel messages-layout"><div class="conversation-list"><div class="tabs"><button class="tab ${chatFilter==='classmate'?'active':''}" data-action="chat-filter" data-filter="classmate">Classmates</button><button class="tab ${chatFilter==='teacher'?'active':''}" data-action="chat-filter" data-filter="teacher">Teachers</button><button class="tab ${chatFilter==='group'?'active':''}" data-action="chat-filter" data-filter="group">Groups</button></div>${filtered.map(c=>`<button class="conversation-item ${c.id===selectedChat?'active':''}" data-action="open-chat" data-id="${esc(c.id)}"><span class="conversation-avatar">${initials(c.chat_name)}</span><span style="min-width:0"><strong>${esc(c.chat_name)}</strong><small>${esc(c.chat_type||'conversation')}</small></span></button>`).join('')||`<div class="empty-state" style="padding:24px 10px"><div class="empty-state-icon">${icon('messages-square')}</div><h3>No conversations</h3><p>Create a conversation to start messaging.</p><button class="button button-secondary button-small" data-action="create-chat">New conversation</button></div>`}</div>
      <div class="conversation-view">${active?`<div class="conversation-view-head"><div><strong>${esc(active.chat_name)}</strong><div class="tiny muted" style="margin-top:3px">${esc(active.chat_type||'conversation')}</div></div><button class="icon-button" data-action="refresh-page" title="Refresh messages">${icon('refresh')}</button></div><div class="conversation-messages" id="conversation-messages">${messages.map(m=>renderChatMessage(m)).join('')||'<div class="messages-placeholder">No messages yet. Start the conversation below.</div>'}</div><div class="message-composer"><input id="message-input" class="text-input" placeholder="Write a message…"><button class="button button-primary button-small" data-action="send-message" data-id="${esc(active.id)}">${icon('send')} Send</button></div>`:`<div class="messages-placeholder">${errorText?'The conversation list could not be loaded.':'Select a conversation or create a new one.'}</div>`}</div></section></div>`;
    const messageRoot=$('#conversation-messages');if(messageRoot)messageRoot.scrollTop=messageRoot.scrollHeight;
    if(active&&isLive())subscribeToChat(active.id);
    else unsubscribeFromChat();
  }
  function renderChatMessage(m){const mine=m.sender_id===userId();return `<div class="message-line ${mine?'mine':''}"><div class="conversation-avatar">${mine?initials(userName()):'•'}</div><div class="bubble">${esc(m.text||'').replace(/\n/g,'<br>')}<small>${fmtTime(m.created_at)} ${m.edited_at?'· edited':''}</small></div></div>`;}
  function subscribeToChat(chatId){
    if(!supa||!isLive())return;unsubscribeFromChat();
    try{messageChannel=supa.channel(`inspiro-chat-${chatId}`).on('postgres_changes',{event:'*',schema:'public',table:'messages',filter:`chat_id=eq.${chatId}`},async()=>{if(currentPage==='messages'&&selectedChat===chatId)await renderPage();}).subscribe();}catch(error){console.warn('Realtime subscription unavailable:',error);}
  }
  function unsubscribeFromChat(){if(messageChannel&&supa){try{supa.removeChannel(messageChannel);}catch{}messageChannel=null;}}
  async function sendChatMessage(chatId,text){
    const clean=text.trim();if(!clean)return;
    if(isLive()){const {error}=await supa.from('messages').insert({chat_id:chatId,sender_id:userId(),text:clean});if(error)throw error;}
    else{local.messages[chatId]=local.messages[chatId]||[];local.messages[chatId].push({id:uid(),chat_id:chatId,sender_id:userId(),text:clean,created_at:nowIso()});saveLocal();}
    await renderPage();
  }
  async function createChat(name,type){
    const clean=name.trim();if(!clean)throw new Error('Enter a conversation name.');
    if(isLive()){const {data,error}=await supa.from('chats').insert({chat_name:clean,chat_type:type}).select().single();if(error)throw error;selectedChat=data.id;}
    else{const chat={id:uid(),chat_name:clean,chat_type:type,created_at:nowIso()};local.chats.unshift(chat);local.messages[chat.id]=[];saveLocal();selectedChat=chat.id;}
    chatFilter=type;await renderPage();toast('Conversation created.');
  }

  async function renderAnnouncements(root){
    let rows=local.announcements||[],errorText='';if(isLive()){try{const {data,error}=await supa.from('announcements').select('*').order('created_at',{ascending:false});if(error)throw error;rows=data||[];}catch(error){errorText=error.message;rows=[];}}
    root.innerHTML=`<div class="page-wrap">${pageHeading('Announcements','Important school news and classroom updates.',`<button class="button button-secondary" data-action="refresh-page">${icon('refresh')} Refresh</button>`)}${errorText?`<div class="key-warning" style="margin-bottom:14px">Announcement query failed: ${esc(errorText)}. Confirm the <span class="mono">announcements</span> table is available for authenticated users.</div>`:''}
      <div class="grid grid-2">${rows.map(a=>`<article class="panel" style="padding:16px"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span class="badge info">SCHOOL UPDATE</span><span class="tiny muted">${fmtDate(a.created_at)}</span></div><h3 style="font:650 14px Manrope;margin:15px 0 8px">${esc(a.title||a.heading||'Announcement')}</h3><p style="font-size:11px;line-height:1.65;color:var(--text-2);margin:0">${esc(a.body||a.message||a.description||'')}</p></article>`).join('')}</div>${rows.length?'<div class="tiny muted" style="margin-top:16px">Showing announcements visible to your account.</div>':emptyState('megaphone','No announcements yet','School notices will appear here when they are published.')}</div>`;
  }

  function renderSettings(root){
    const sections=[['profile','Profile'],['ai','AI assistant'],['appearance','Appearance']];
    let panel='';
    if(settingsTab==='profile')panel=`<div class="settings-section"><h3>Your profile</h3><p>Make your student space feel like yours.</p>
      <div class="profile-edit-hero"><div class="profile-photo-preview" id="profile-photo-preview">${prefs.profilePhotoDataUrl?`<img src="${esc(prefs.profilePhotoDataUrl)}" alt="Your profile picture">`:esc(initials(userName()))}</div><div class="profile-photo-copy"><strong>Profile picture</strong><span>Choose a photo from your device. It is resized and saved on this browser.</span><div class="profile-photo-actions"><button class="button button-secondary button-small" type="button" data-action="pick-profile-photo">${icon('image')} Choose photo</button>${prefs.profilePhotoDataUrl?`<button class="button button-danger button-small" type="button" data-action="remove-profile-photo">Remove</button>`:''}</div></div></div>
      <input id="profile-photo-input" class="visually-hidden-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif">
      <form data-form="settings-profile" class="form-stack profile-name-form"><div class="form-field"><label for="profile-display-name">Display name</label><input id="profile-display-name" class="text-input" value="${esc(userName())}" maxlength="60" required></div><div class="form-field"><label>Email address</label><input class="text-input" value="${esc(userEmail())}" disabled></div><div><button class="button button-primary" type="submit">Save profile</button></div></form><div class="divider"></div><button class="button button-danger button-small" data-action="sign-out">${icon('log-out')} Sign out</button></div>`;
    if(settingsTab==='ai')panel=`<div class="settings-section"><h3>Inspiro AI</h3><p>Add your Groq key to power AI explanations, notebook answers and study help.</p><form data-form="settings-ai" class="form-stack"><div class="form-field"><label for="groq-key">Groq API key</label><input id="groq-key" class="text-input" type="password" value="${esc(prefs.groqKey||GROQ_EXAMPLE_KEY)}" placeholder="gsk_REPLACE_WITH_YOUR_GROQ_API_KEY" autocomplete="off"><span class="hint">The prefilled value is only an example. Replace it with your own key before saving. Avoid using your personal key on shared devices.</span></div><div class="form-row"><div class="form-field"><label>AI model</label><input class="text-input" value="${esc(CONFIG.groqModel||'openai/gpt-oss-120b')}" disabled></div><div class="form-field"><label>Provider</label><input class="text-input" value="Groq" disabled></div></div><div class="key-warning">Your personal API key stays in this browser profile. Anyone using this browser profile could inspect it, so keep the device private.</div><div><button class="button button-primary" type="submit">Save AI settings</button><button class="button button-secondary button-small" style="margin-left:7px" type="button" data-action="test-groq">Test connection</button></div></form></div>`;
    if(settingsTab==='appearance')panel=`<div class="settings-section"><h3>Appearance</h3><p>Choose how your workspace looks on this device.</p><div class="toggle-row"><div class="toggle-copy"><strong>Dark appearance</strong><span>Use the deep, Supabase-inspired dark workspace.</span></div><button class="switch ${(prefs.theme||'dark')==='dark'?'on':''}" data-action="toggle-theme" aria-label="Toggle dark appearance"></button></div><div class="toggle-row"><div class="toggle-copy"><strong>Liquid cursor glow</strong><span>A soft colour blur follows your pointer across the workspace.</span></div><button class="switch ${prefs.liquidCursor===false?'':'on'}" data-action="toggle-liquid-cursor" aria-label="Toggle liquid cursor glow"></button></div><div class="toggle-row"><div class="toggle-copy"><strong>Remember this browser</strong><span>Your theme, profile picture and demo work stay on this device.</span></div><span class="badge success">ENABLED</span></div><div class="divider"></div><button class="button button-danger button-small" data-action="clear-local-data">${icon('trash')} Clear local demo data</button></div>`;
    root.innerHTML=`<div class="page-wrap">${pageHeading('Settings','Personalize your student profile, AI assistant and workspace appearance.')}
      <div class="settings-grid"><nav class="panel settings-nav">${sections.map(([id,label])=>`<button class="${settingsTab===id?'active':''}" data-action="settings-tab" data-tab="${id}">${esc(label)}</button>`).join('')}</nav><section class="panel">${panel}</section></div></div>`;
  }

  function modal(title,body,{footer='',wide=false}={}){
    $('#modal-root').innerHTML=`<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide?'modal-wide':''}" role="dialog" aria-modal="true"><div class="modal-header"><h2>${esc(title)}</h2><button class="icon-button" data-action="close-modal" aria-label="Close">${icon('x')}</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}</section></div>`;
  }
  function closeModal(){$('#modal-root').innerHTML='';}
  function openAiKeyModal(){navigate('settings');settingsTab='ai';renderPage();}
  function showSqlSetup(){
    const body=`<div class="form-stack"><p class="muted tiny">Apply the supplied SQL files in your Supabase SQL Editor. The Flutter project already includes the notebook, classroom, file-storage and messaging additions.</p><div class="code-block">1. supabase_notebooks_schema.sql\n2. supabase_classroom_schema.sql\n3. 20260908150000_add_file_manager_storage.sql\n4. supabase_messaging_schema.sql\n5. supabase_security_hardening.sql</div><div class="key-warning">Your current source bundle references <span class="mono">file_manager_folders</span> and folder metadata as well. The included folder migration adds the missing folder table if it is not already present. Review policies before running it on an existing production database.</div><p class="tiny muted">The app's messages and announcements depend on existing tables not fully defined in the supplied SQL files. If those tables are missing, their pages will show a clear query error instead of pretending to sync.</p></div>`;
    modal('Database setup checklist',body,{footer:`<button class="button button-secondary" data-action="close-modal">Close</button><button class="button button-primary" data-action="download-sql">${icon('download')} Download setup SQL</button>`});
  }
  function openAiKeyModalInline(){
    modal('Configure Inspiro AI',`<form data-form="modal-ai" id="modal-ai-form" class="form-stack"><div class="form-field"><label for="modal-groq-key">Groq API key</label><input id="modal-groq-key" class="text-input" type="password" value="${esc(prefs.groqKey||'')}" placeholder="gsk_…" required></div><div class="key-warning">This key is saved in this browser. Do not use a shared machine or publish a browser app with a private API key.</div></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="modal-ai-form" type="submit">Save key</button>`});
  }
  function openCreateNotebookModal(){modal('Create notebook',`<form data-form="create-notebook" id="create-notebook-form" class="form-stack"><div class="form-field"><label for="new-notebook-title">Notebook name</label><input id="new-notebook-title" class="text-input" placeholder="e.g. Biology · Chapter 5" maxlength="80" required autofocus></div><div class="form-field"><label for="new-notebook-summary">Description <span class="muted">(optional)</span></label><input id="new-notebook-summary" class="text-input" placeholder="What are you studying?"></div></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="create-notebook-form" type="submit">Create notebook</button>`});}
  function openAddSourceModal(){modal('Add notebook source',`<form data-form="create-source" id="create-source-form" class="form-stack"><div class="form-field"><label for="source-file">Upload a source file</label><input id="source-file" type="file" class="text-input" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"><span class="hint">TXT, Markdown and text-based PDF. Maximum 10 MB.</span></div><div class="divider"></div><div class="form-field"><label for="source-title">Or paste text</label><input id="source-title" class="text-input" placeholder="Source title (e.g. Class notes)"></div><div class="form-field"><textarea id="source-text" class="textarea-input" placeholder="Paste your study notes or reference text here…"></textarea></div></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="create-source-form" type="submit">Add source</button>`});}
  function openCreateNoteModal(note=null){modal(note?'Edit note':'New note',`<form data-form="save-note" id="save-note-form" class="form-stack"><input type="hidden" id="note-id" value="${esc(note?.id||'')}"><div class="note-editor"><input id="note-title" value="${esc(note?.title||'')}" placeholder="Untitled note" required><textarea id="note-content" placeholder="Write your notes here…">${esc(note?.content||'')}</textarea></div></form>`,{wide:true,footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="save-note-form" type="submit">Save note</button>`});}
  async function openSubmitAssignmentModal(id){
    let assignments=local.assignments||[],courses=local.courses||[];if(isLive()){try{const c=await supa.from('classroom_courses').select('*');if(!c.error)courses=c.data||[];const ids=courses.map(x=>x.id);if(ids.length){const a=await supa.from('classroom_assignments').select('*').in('course_id',ids);if(!a.error)assignments=a.data||[];}}catch{}}
    const assignment=assignments.find(a=>a.id===id);if(!assignment){toast('Assignment not found.','error');return;}let submission=null;try{submission=await getSubmission(id);}catch(error){toast(error.message,'error');}
    const course=courses.find(c=>c.id===assignment.course_id);
    modal(assignment.title,`<div class="form-stack"><div><span class="badge info">${esc(course?.name||'CLASSWORK')}</span><p class="tiny muted" style="margin:9px 0 0">Due ${fmtDate(assignment.due_at)}</p></div><p style="font-size:11px;line-height:1.65;color:var(--text-2);margin:0">${esc(assignment.description||'No further instructions.')}</p><form data-form="submit-assignment" id="submit-assignment-form" class="form-stack"><input type="hidden" id="assignment-id" value="${esc(id)}"><div class="form-field"><label for="assignment-response">Your response</label><textarea id="assignment-response" class="textarea-input" placeholder="Write your answer or paste your work here…">${esc(submission?.text||'')}</textarea></div></form>${submission?`<span class="badge success">Last submitted ${fmtTime(submission.submitted_at)}</span>`:''}</div>`,{footer:`<button class="button button-secondary" data-action="close-modal">Close</button><button class="button button-primary" form="submit-assignment-form" type="submit">${submission?'Update submission':'Submit work'}</button>`});
  }
  function openCreateChatModal(){modal('New conversation',`<form data-form="create-chat" id="create-chat-form" class="form-stack"><div class="form-field"><label for="chat-name">Conversation or group name</label><input id="chat-name" class="text-input" placeholder="e.g. Science revision group" required></div><div class="form-field"><label for="chat-type">Conversation type</label><select id="chat-type" class="select-input"><option value="classmate">Classmate</option><option value="teacher">Teacher</option><option value="group">Group</option></select></div><p class="tiny muted">This creates a chat record using the same chat type and name fields as your Flutter app. Participant membership and RLS are controlled by your existing database setup.</p></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="create-chat-form" type="submit">Create conversation</button>`});}
  function openCreateFolderModal(){modal('Create folder',`<form data-form="create-folder" id="create-folder-form" class="form-stack"><div class="form-field"><label for="folder-name">Folder name</label><input id="folder-name" class="text-input" placeholder="e.g. Science project" required></div></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="create-folder-form" type="submit">Create folder</button>`});}
  function openRenameFileModal(id){const f=local.files.find(x=>x.id===id);if(!f){if(isLive()){supa.from('file_manager_files').select('name').eq('id',id).single().then(({data})=>openRenameFileModalResolved(id,data?.name||''));return;}}openRenameFileModalResolved(id,f?.name||'');}
  function openRenameFileModalResolved(id,name){modal('Rename file',`<form data-form="rename-file" id="rename-file-form" class="form-stack"><input type="hidden" id="rename-file-id" value="${esc(id)}"><div class="form-field"><label for="rename-file-name">File name</label><input id="rename-file-name" class="text-input" value="${esc(name)}" required></div></form>`,{footer:`<button class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" form="rename-file-form" type="submit">Save name</button>`});}
  function openFileActionsModal(id){modal('File actions',`<div class="form-stack"><button class="button button-secondary" data-action="file-download" data-id="${esc(id)}">${icon('download')} Download</button><button class="button button-secondary" data-action="file-rename" data-id="${esc(id)}">${icon('edit')} Rename</button><button class="button button-danger" data-action="file-delete" data-id="${esc(id)}">${icon('trash')} Delete</button></div>`,{footer:`<button class="button button-secondary" data-action="close-modal">Close</button>`});}

  async function handleActions(event){
    const target=event.target.closest('[data-action]');if(!target)return;
    const action=target.dataset.action;const id=target.dataset.id;const page=target.dataset.page;
    try{
      switch(action){
        case'close-modal':closeModal();break;
        case'backdrop-close':if(event.target===target)closeModal();break;
        case'create-notebook':openCreateNotebookModal();break;
        case'open-notebook':selectedNotebook=id;notebookTab='chat';closeSearch();await renderPage();break;
        case'notebook-menu':modal('Notebook actions',`<div class="form-stack"><button class="button button-secondary" data-action="open-notebook" data-id="${esc(id)}">${icon('book-open')} Open notebook</button><button class="button button-danger" data-action="delete-notebook" data-id="${esc(id)}">${icon('trash')} Delete notebook</button></div>`,{footer:`<button class="button button-secondary" data-action="close-modal">Close</button>`});break;
        case'delete-notebook':closeModal();await deleteNotebook(id);break;
        case'back-notebooks':selectedNotebook=null;await renderPage();break;
        case'add-source':openAddSourceModal();break;
        case'delete-source':await removeSource(id);break;
        case'notebook-tab':notebookTab=target.dataset.tab;await renderPage();break;
        case'ask-notebook':{const input=$('#notebook-question');const text=input?.value||'';await askNotebook(id||selectedNotebook,text);break;}
        case'notebook-summary':await summarizeNotebook(id||selectedNotebook);break;
        case'create-note':openCreateNoteModal();break;
        case'edit-note':{const data=await getNotebookData(selectedNotebook);openCreateNoteModal(data.notes.find(n=>n.id===id));break;}
        case'delete-note':await deleteNote(id);break;
        case'save-last-answer':await saveLastAnswer(id||selectedNotebook);break;
        case'open-ai-key':openAiKeyModalInline();break;
        case'send-ai':{const input=$('#ai-input');const text=input?.value||'';if(!text.trim())break;input.value='';await sendGeneralAi(text);break;}
        case'use-ai-prompt':{const value=target.dataset.prompt||'';const input=$('#ai-input');if(input){input.value=value;input.focus();}break;}
        case'clear-ai-chat':if(confirm('Clear the Inspiro AI conversation saved in this browser?')){local.aiMessages=[];saveLocal();renderPage();toast('AI chat cleared.');}break;
        case'navigate-page':navigate(page);break;
        case'navigate-settings':settingsTab='profile';navigate('settings');break;
        case'refresh-page':await renderPage();toast('Workspace refreshed.');break;
        case'copy-text':await copyText(target.dataset.value||'');toast('Copied to clipboard.');break;
        case'show-sql-setup':showSqlSetup();break;
        case'download-sql':downloadSqlBundle();break;
        case'create-folder':openCreateFolderModal();break;
        case'choose-upload':$('#file-upload-input')?.click();break;
        case'file-filter':fileFilter=target.dataset.filter;currentFolder=null;await renderPage();break;
        case'open-folder':currentFolder=id;await renderPage();break;
        case'root-folder':currentFolder=null;await renderPage();break;
        case'file-download':closeModal();await downloadFile(id);break;
        case'file-delete':closeModal();await deleteFile(id);break;
        case'file-rename':closeModal();openRenameFileModal(id);break;
        case'file-actions':openFileActionsModal(id);break;
        case'chat-filter':chatFilter=target.dataset.filter;selectedChat=null;await renderPage();break;
        case'open-chat':selectedChat=id;await renderPage();break;
        case'create-chat':openCreateChatModal();break;
        case'send-message':{const input=$('#message-input');const text=input?.value||'';await sendChatMessage(id,text);break;}
        case'settings-tab':settingsTab=target.dataset.tab;await renderPage();break;
        case'pick-profile-photo':$('#profile-photo-input')?.click();break;
        case'remove-profile-photo':delete prefs.profilePhotoDataUrl;persistPrefs();updateUserChrome();await renderPage();toast('Profile picture removed.');break;
        case'toggle-liquid-cursor':prefs.liquidCursor=prefs.liquidCursor===false?true:false;persistPrefs();document.body.classList.toggle('liquid-cursor-off',prefs.liquidCursor===false);await renderPage();toast(prefs.liquidCursor===false?'Liquid cursor glow turned off.':'Liquid cursor glow turned on.');break;
        case'toggle-theme':prefs.theme=(prefs.theme||'dark')==='dark'?'light':'dark';persistPrefs();await renderPage();break;
        case'test-groq':{if(!prefs.groqKey){toast('Add your Groq API key first.','error');break;}target.disabled=true;target.textContent='Testing…';try{await callGroq([{role:'user',content:'Reply with the single word READY.'}],{maxTokens:16});toast('Groq connection looks good.');}catch(error){toast(error.message,'error');}finally{target.disabled=false;target.textContent='Test connection';}break;}
        case'sign-out':await signOut();break;
        case'clear-local-data':if(confirm('Clear all browser-only demo notebooks, files, chats and preferences? This does not delete anything from Supabase.')){localStorage.removeItem(STORE_KEY);local=seedData();saveLocal();selectedNotebook=null;selectedChat=null;toast('Local demo data reset.');await renderPage();}break;
        case'classwork-demo':toast('Demo assignments are available when you enter the demo workspace.');break;
        case'back-to-top':$('#page-content').scrollTo({top:0,behavior:'smooth'});break;
        case'search-page':closeSearch();navigate(page);break;
      }
    }catch(error){console.error(error);toast(error.message||'That action could not be completed.','error');}
  }
  async function handleForms(event){
    const form=event.target.closest('form[data-form]');if(!form)return;event.preventDefault();if(busy)return;busy=true;
    const submit=$('button[type="submit"]',form);if(submit){submit.disabled=true;submit.dataset.oldText=submit.textContent;}
    try{
      switch(form.dataset.form){
        case'create-notebook':await createNotebook($('#new-notebook-title').value,$('#new-notebook-summary').value);closeModal();break;
        case'create-source':{
          const file=$('#source-file')?.files?.[0],text=$('#source-text')?.value||'',title=$('#source-title')?.value.trim()||'Pasted notes';const nb=selectedNotebook;
          if(file)await addSourceFile(nb,file);else if(text.trim())await addNotebookSource(nb,{title,textContent:text,mimeType:'text/plain'});else throw new Error('Choose a file or paste some text.');closeModal();break;
        }
        case'save-note':await createOrUpdateNote({id:$('#note-id').value||null,title:$('#note-title').value,content:$('#note-content').value});closeModal();break;
        case'submit-assignment':await saveSubmission($('#assignment-id').value,$('#assignment-response').value);closeModal();break;
        case'create-folder':await createFolder($('#folder-name').value);closeModal();break;
        case'rename-file':await renameFile($('#rename-file-id').value,$('#rename-file-name').value);closeModal();break;
        case'create-chat':await createChat($('#chat-name').value,$('#chat-type').value);closeModal();break;
        case'settings-profile':{
          const name=$('#profile-display-name').value.trim();if(!name)throw new Error('Enter a display name.');
          if(isLive()){const {error}=await supa.auth.updateUser({data:{username:name}});if(error)throw error;const {data}=await supa.auth.getUser();session={...session,user:data.user};}
          else{prefs.displayName=name;persistPrefs();session.user.user_metadata.username=name;}
          updateUserChrome();toast('Profile updated.');break;
        }
        case'settings-ai':{const nextKey=$('#groq-key').value.trim();prefs.groqKey=nextKey===GROQ_EXAMPLE_KEY?'':nextKey;persistPrefs();if(nextKey===GROQ_EXAMPLE_KEY){toast('Replace the sample with your own Groq API key before saving.','error');}else{toast(prefs.groqKey?'Groq key saved in this browser.':'Groq key removed.');}await renderPage();break;}
        case'modal-ai':{const nextKey=$('#modal-groq-key').value.trim();prefs.groqKey=nextKey===GROQ_EXAMPLE_KEY?'':nextKey;persistPrefs();closeModal();toast(prefs.groqKey?'AI key saved.':'AI key removed.');await renderPage();break;}
        case'settings-connection':{
          const url=$('#supabase-url').value.trim().replace(/\/$/,''),key=$('#supabase-key').value.trim();if(!/^https:\/\//.test(url)||!key)throw new Error('Enter a valid HTTPS project URL and publishable key.');prefs.supabaseUrl=url;prefs.supabaseKey=key;persistPrefs();toast('Connection details saved. Reinitialising Supabase…');await sleep(350);location.reload();break;
        }
      }
    }catch(error){toast(error.message||'Could not save the form.','error');}
    finally{busy=false;if(submit){submit.disabled=false;}}
  }
  async function saveProfilePhoto(file){
    if(!file)return;
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type||'')){toast('Choose a PNG, JPG, WEBP or GIF image.','error');return;}
    if(file.size>8*1024*1024){toast('Choose an image smaller than 8 MB.','error');return;}
    try{
      const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read that image.'));reader.readAsDataURL(file);});
      const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('That image could not be opened.'));img.src=source;});
      const maxSide=512,scale=Math.min(1,maxSide/Math.max(image.width,image.height));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
      const context=canvas.getContext('2d');if(!context)throw new Error('Image editing is unavailable in this browser.');
      context.drawImage(image,0,0,canvas.width,canvas.height);
      prefs.profilePhotoDataUrl=canvas.toDataURL('image/jpeg',.84);persistPrefs();updateUserChrome();await renderPage();toast('Profile picture updated.');
    }catch(error){toast(error.message||'Could not update your profile picture.','error');}
  }
  async function handleChanges(event){
    if(event.target.id==='profile-photo-input'){const file=event.target.files?.[0];event.target.value='';await saveProfilePhoto(file);}
    if(event.target.id==='file-upload-input'){const files=[...event.target.files];event.target.value='';await uploadFiles(files);}
    if(event.target.id==='file-search'){fileSearch=event.target.value;const q=fileSearch.toLowerCase();$$('.file-card').forEach(card=>{const name=$('h4',card)?.textContent.toLowerCase()||'';card.style.display=name.includes(q)?'':'none';});}
  }
  document.addEventListener('input',event=>{
    if(event.target.id==='global-search-input')renderSearchResults();
    if(event.target.id==='file-search')handleChanges(event);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey){
      if(event.target?.id==='ai-input'){event.preventDefault();$('#ai-send')?.click();}
      if(event.target?.id==='message-input'){event.preventDefault();$('[data-action="send-message"]')?.click();}
    }
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&event.target?.id==='notebook-question'){event.preventDefault();$('[data-action="ask-notebook"]')?.click();}
  });
  document.addEventListener('dragover',event=>{const zone=event.target.closest('#file-drop-zone');if(zone){event.preventDefault();zone.classList.add('drag');}});
  document.addEventListener('dragleave',event=>{const zone=event.target.closest('#file-drop-zone');if(zone)zone.classList.remove('drag');});
  document.addEventListener('drop',async event=>{const zone=event.target.closest('#file-drop-zone');if(zone){event.preventDefault();zone.classList.remove('drag');await uploadFiles([...event.dataTransfer.files]);}});

  async function copyText(value){try{await navigator.clipboard.writeText(String(value));}catch{const input=document.createElement('textarea');input.value=value;document.body.append(input);input.select();document.execCommand('copy');input.remove();}}
  function downloadText(filename,text,mime='text/plain'){
    const blob=new Blob([text],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  function downloadSqlBundle(){
    const link=document.createElement('a');
    link.href='database/lodha-inspiro-setup-bundle.sql';
    link.download='lodha-inspiro-setup-bundle.sql';
    document.body.append(link);link.click();link.remove();
    toast('Combined SQL migration bundle downloaded. Review it before running on your live project.');
  }

  // Use local connection overrides saved from the Settings page.
  const originalInitSupabase = initSupabase;
  // Recreate the client from saved overrides before the first sign-in check.
  // (The default values remain the ones taken from the supplied Flutter source.)
  if (prefs.displayName) { /* used by userName() below */ }

  // App startup.
  boot();
})();