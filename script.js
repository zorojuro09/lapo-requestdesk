// â”€â”€ CONFIG â”€â”€
const DEPTS = [
  {name:'IT & Networking', color:'#1d4ed8', bg:'#eff6ff', avatar:'#3b82f6'},
  {name:'Human Resources', color:'#6d28d9', bg:'#f5f3ff', avatar:'#8b5cf6'},
  {name:'Finance',         color:'#065f46', bg:'#d1fae5', avatar:'#10b981'},
  {name:'Procurement',     color:'#0f766e', bg:'#ecfeff', avatar:'#06b6d4'},
  {name:'Operations',      color:'#92400e', bg:'#fef3c7', avatar:'#f59e0b'},
  {name:'Management',      color:'#1e3a5f', bg:'#dbeafe', avatar:'#2563eb'},
  {name:'Customer Service',color:'#831843', bg:'#fce7f3', avatar:'#ec4899'},
  {name:'Compliance',      color:'#4c1d95', bg:'#ede9fe', avatar:'#7c3aed'},
  {name:'Admin',           color:'#374151', bg:'#f3f4f6', avatar:'#6b7280'},
];

const DEPT_NAMES = DEPTS.map(d=>d.name);
const PRIORITY_ORDER = {High:0,Medium:1,Low:2};
const DEMO_MODE = true;

let requests = [];
let nextId = 1;
let selectedPriority = 'High';
let currentStatusFilter = 'all';
let currentDeptFilter = null;
let selectedDepartment = null;
let recentlyUpdatedId = null;
let notificationRegistration = null;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const notificationIcon = 'assets/logo.png';

// â”€â”€ SEED â”€â”€
function seed(){
  const samples = [
    {title:'Network port not working - Finance floor 2',desc:'The network port at desk 14B in the Finance department on the second floor has been faulty since Monday. Three staff members are sharing a single cable, causing slowdowns.',from:'Finance',to:'IT & Networking',author:'Amaka Osei',priority:'High',status:'open',created:hoursAgo(3)},
    {title:'Request for two additional office chairs',desc:'The Operations team received two new junior hires who do not have dedicated chairs. We need two ergonomic chairs from Admin by end of this week.',from:'Operations',to:'Admin',author:'Tunde Adewale',priority:'Medium',status:'in-progress',created:hoursAgo(6)},
    {title:'Staff ID card printing for new hires',desc:'Three new staff members in Customer Service completed onboarding last week and still do not have ID cards. Please advise on the printing schedule.',from:'Customer Service',to:'Human Resources',author:'Ngozi Ibe',priority:'High',status:'open',created:hoursAgo(1)},
    {title:'Monthly payroll figures for June',desc:'Finance requires the final headcount and any salary adjustments for June payroll processing. Deadline is this Friday. Please send to finance@lapo.ng.',from:'Finance',to:'Human Resources',author:'Chukwuma Eze',priority:'High',status:'in-progress',created:hoursAgo(10)},
    {title:'Access rights for new IT intern',desc:'A new networking intern joined the team today. We need access credentials for the internal system, email account, and VPN configured.',from:'IT & Networking',to:'Human Resources',author:'Damilola Afolabi',priority:'Medium',status:'done',created:hoursAgo(24)},
    {title:'Compliance training materials needed',desc:'The Compliance team is preparing mandatory AML training for all loan officers. We need a projector and a training room for 3 days next week.',from:'Compliance',to:'Admin',author:'Fatima Sule',priority:'Low',status:'open',created:hoursAgo(2)},
    {title:'Quarterly audit documents - IT systems',desc:'The Compliance team requires full documentation of all IT infrastructure changes made in Q2, including network topology updates and system access logs.',from:'Compliance',to:'IT & Networking',author:'Emeka Nwosu',priority:'High',status:'done',created:hoursAgo(48)},
    {title:'Budget approval for team offsite',desc:'Operations is requesting approval for the annual team performance offsite. Estimated cost is NGN 450,000. Budget proposal document has been shared.',from:'Operations',to:'Management',author:'Blessing Okonkwo',priority:'Medium',status:'open',created:hoursAgo(5)},
  ];
  samples.forEach(s=>{requests.push({id:nextId++,...s})});
}

function hoursAgo(h){return new Date(Date.now()-h*3600000)}

function timeAgo(d){
  const s=(Date.now()-new Date(d))/1000;
  if(s<60) return 'Just now';
  if(s<3600) return `${Math.floor(s/60)}m ago`;
  if(s<86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400000)}d ago`;
}

// â”€â”€ DEPT CONFIG â”€â”€
function deptCfg(name){return DEPTS.find(d=>d.name===name)||{name,color:'#374151',bg:'#f3f4f6',avatar:'#6b7280'}}
function initials(name){return name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}

// â”€â”€ FILTERS & NAV â”€â”€
function setStatusView(s, navEl, tabEl){
  currentStatusFilter = s;
  if(navEl){document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));navEl.classList.add('active')}
  if(tabEl){document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));tabEl.classList.add('active')}
  render();
}

function setDeptFilter(dept){
  currentDeptFilter = currentDeptFilter===dept ? null : dept;
  buildDeptFilters();
  render();
}

function buildDeptFilters(){
  const container = document.getElementById('dept-filters');
  if(!container) return; // sidebar filter removed — safely exit
  const depts = [...new Set(requests.map(r=>r.to))];
  if(!depts.length){ container.innerHTML = ''; return; }
  container.innerHTML = depts.map(d=>{
    const cfg = deptCfg(d);
    const active = currentDeptFilter===d ? 'active' : '';
    return`<div class="dept-item ${active}" onclick="setDeptFilter('${d}')">
      <div class="dept-dot" style="background:${cfg.color}"></div>
      <span>${d}</span>
    </div>`;
  }).join('');
}

// â”€â”€ RENDER â”€â”€
function render(){
  const search = document.getElementById('search-input').value.toLowerCase();
  const sort = document.getElementById('sort-select').dataset.value || 'newest';

  const base = selectedDepartment
    ? (currentStatusFilter === 'sent' ? requests.filter(r=>r.from===selectedDepartment) : requests.filter(r=>r.from===selectedDepartment || r.to===selectedDepartment))
    : requests.slice();

  let filtered = base.filter(r=>{
    const matchStatus = (currentStatusFilter==='all' || currentStatusFilter==='sent') || r.status===currentStatusFilter;
    const matchDept = !currentDeptFilter || r.to===currentDeptFilter;
    const matchSearch = !search || r.title.toLowerCase().includes(search) || r.desc.toLowerCase().includes(search) || r.from.toLowerCase().includes(search) || r.to.toLowerCase().includes(search);
    return matchStatus && matchDept && matchSearch;
  });

  if(sort==='oldest') filtered.sort((a,b)=>new Date(a.created)-new Date(b.created));
  else if(sort==='priority') filtered.sort((a,b)=>PRIORITY_ORDER[a.priority]-PRIORITY_ORDER[b.priority]);
  else filtered.sort((a,b)=>new Date(b.created)-new Date(a.created));

  const open = filtered.filter(r=>r.status==='open');
  const prog = filtered.filter(r=>r.status==='in-progress');
  const done = filtered.filter(r=>r.status==='done');

  // Update counts (scope to selected department when set)
  const allR = selectedDepartment ? requests.filter(r=>r.from===selectedDepartment || r.to===selectedDepartment) : requests;
  document.getElementById('tab-all').textContent = filtered.length;
  document.getElementById('tab-open').textContent = open.length;
  document.getElementById('tab-prog').textContent = prog.length;
  document.getElementById('tab-done').textContent = done.length;
  const navAllEl = document.getElementById('nav-all'); if(navAllEl) navAllEl.textContent = allR.length;
  const navOpenEl = document.getElementById('nav-open'); if(navOpenEl) navOpenEl.textContent = allR.filter(r=>r.status==='open').length;
  const navProgEl = document.getElementById('nav-progress'); if(navProgEl) navProgEl.textContent = allR.filter(r=>r.status==='in-progress').length;
  const navDoneEl = document.getElementById('nav-done'); if(navDoneEl) navDoneEl.textContent = allR.filter(r=>r.status==='done').length;
  document.getElementById('top-open').textContent = allR.filter(r=>r.status==='open').length;
  document.getElementById('top-progress').textContent = allR.filter(r=>r.status==='in-progress').length;
  document.getElementById('sum-total').textContent = allR.length;
  document.getElementById('sum-overdue').textContent = allR.filter(r=>r.status!=='done'&&r.priority==='High'&&(Date.now()-new Date(r.created))>86400000).length;
  document.getElementById('sum-resolved').textContent = allR.filter(r=>r.status==='done'&&(Date.now()-new Date(r.created))<86400000).length;

  // Update Sent nav count
  const sentCount = selectedDepartment ? requests.filter(r=>r.from===selectedDepartment).length : 0;
  const navSentEl = document.getElementById('nav-sent'); if(navSentEl) navSentEl.textContent = sentCount;

  // Page title
  const titleEl = document.getElementById('page-title');
  if(currentStatusFilter === 'sent') titleEl.textContent = 'Sent Requests';
  else if(currentStatusFilter === 'open') titleEl.textContent = 'Open Requests';
  else if(currentStatusFilter === 'in-progress') titleEl.textContent = 'In Progress';
  else if(currentStatusFilter === 'done') titleEl.textContent = 'Resolved';
  else titleEl.textContent = 'All Requests';

  const board = document.getElementById('board');
  board.classList.toggle('sent', currentStatusFilter === 'sent');
  if(currentStatusFilter === 'sent'){
    board.innerHTML = renderSentList(filtered);
  } else {
    board.innerHTML = `
      ${renderColumn('Open',open,'col-open','&bull;','open')}
      ${renderColumn('In Progress',prog,'col-progress','&bull;','in-progress')}
      ${renderColumn('Resolved',done,'col-done','&#10003;','done')}
    `;
  }
  enhanceMicroInteractions();
  pulseRecentlyUpdatedCard();
}

function renderSentList(items){
  if(!items || items.length===0) return `<div class="col-empty"><div class="col-empty-icon">&#128221;</div><div class="col-empty-text">No sent requests</div></div>`;
  return `<div class="sent-list">${items.map(r=>{
    const statusLabel = r.status==='in-progress'?'In Progress':r.status==='done'?'Resolved':'Open';
    const statusClass = r.status==='in-progress'?'in-progress':r.status==='done'?'done':'open';
    return `
      <div class="sent-card" data-request-id="${r.id}">
        <div class="sent-left">
          <div class="sent-title">${r.title}</div>
          <div class="sent-meta">To <strong>${r.to}</strong></div>
        </div>
        <div class="sent-right">
          <span class="status-badge ${statusClass}">${statusLabel}</span>
          <span class="sent-time">${timeAgo(r.created)}</span>
          <button class="btn btn-ghost" onclick="openModal(${r.id})">View</button>
        </div>
      </div>`;
  }).join('')}</div>`;
}

// â”€â”€ RENDER HELPERS â”€â”€
function renderColumn(label, items, cls, icon, status){
  return`<div class="column ${cls}">
    <div class="column-header">
      <div class="col-title-row">
        <div class="col-icon">${icon}</div>
        <span class="col-title">${label}</span>
      </div>
      <span class="col-count">${items.length}</span>
    </div>
    <div class="col-bar"></div>
    <div class="col-cards">
      ${items.length===0?`<div class="col-empty"><div class="col-empty-icon">${icon}</div><div class="col-empty-text">No ${label.toLowerCase()} requests</div></div>`:items.map((r,index)=>renderCard(r,index)).join('')}
    </div>
  </div>`;
}

// Return HTML for card action buttons. If the current viewer is the sending
// department (selectedDepartment === r.from) they should not be able to start
// or mark their own request; only the Delete button is shown.
function cardActionsHTML(r){
  if(selectedDepartment && selectedDepartment === r.from){
    return `<button class="action-btn danger" onclick="deleteReq(${r.id})">
      <i class="icon icon-trash"></i>
    </button>`;
  }
  let html = '';
  if(r.status==='open') html += `<button class="action-btn primary" onclick="moveStatus(${r.id},'in-progress')">
        <i class="icon icon-play"></i>
        Start
      </button>`;
  if(r.status==='in-progress') html += `<button class="action-btn done-btn" onclick="moveStatus(${r.id},'done')">
        <i class="icon icon-check"></i>
        Mark resolved
      </button>`;
  if(r.status==='done') html += `<button class="action-btn" onclick="moveStatus(${r.id},'open')" style="color:var(--muted)">Reopen</button>`;
  html += `<button class="action-btn danger" onclick="deleteReq(${r.id})">
        <i class="icon icon-trash"></i>
      </button>`;
  return html;
}

function renderCard(r,index=0){
  const cfg = deptCfg(r.to);
  const fromCfg = deptCfg(r.from);
  const pClass = r.priority==='High'?'high':r.priority==='Medium'?'medium':'low';
  return `<div class="req-card ${r.status} priority-${pClass.toLowerCase()} card-anim" data-request-id="${r.id}" style="--card-index:${index}" onclick="openModal(${r.id})">
    <div class="card-top">
      <span class="card-id">REQ-${String(r.id).padStart(3,'0')}</span>
      <span class="priority-pill ${pClass}"><span class="priority-dot"></span>${r.priority}</span>
    </div>
    <div class="card-title">${r.title}</div>
    <div class="card-desc">${r.desc}</div>
    <div class="card-tags">
      <span class="tag" style="background:${fromCfg.bg};color:${fromCfg.color}">${r.from}</span>
      <span style="font-size:11px;color:var(--muted);align-self:center">&rarr;</span>
      <span class="tag" style="background:${cfg.bg};color:${cfg.color}">${r.to}</span>
    </div>
    <div class="card-footer">
      <div class="card-meta">
        <div class="card-avatar" style="background:${fromCfg.avatar}">${initials(r.author)}</div>
        <span class="card-from" style="font-size:11px;color:var(--muted)">${r.author}</span>
      </div>
      <span class="card-time">${timeAgo(r.created)}</span>
    </div>
    <div class="card-actions" onclick="event.stopPropagation()">
      ${cardActionsHTML(r)}
    </div>
  </div>`;
}

// â”€â”€ ACTIONS â”€â”€
function moveStatus(id, status){
  const r = requests.find(x=>x.id===id);
  if(!r) return;
  const prevStatus = r.status;
  r.status = status;
  recentlyUpdatedId = id;
  render();
  buildDeptFilters();
  const labels = {'open':'Reopened','in-progress':'Request started','done':'Marked as resolved'};
  toast(labels[status]||'Updated', status==='done'?'success':status==='in-progress'?'warn':'');
  saveRequestsToStorage();
  // Write a status-change event so the sender's window gets notified
  try{
    const changeEvent = { requestId: r.id, title: r.title, from: r.from, to: r.to, priority: r.priority, newStatus: status, prevStatus, changedBy: selectedDepartment, ts: Date.now() };
    localStorage.setItem('lapo_status_change', JSON.stringify(changeEvent));
    // Remove it immediately so next change always fires the storage event
    setTimeout(()=>{ try{ localStorage.removeItem('lapo_status_change'); }catch(e){} }, 200);
    // Notify server so original sender (or other devices) can get a system push
    try{ fetch('/notify', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'status', request: changeEvent }) }).catch(()=>{}); }catch(e){}
  }catch(e){}
}

function deleteReq(id){
  requests = requests.filter(r=>r.id!==id);
  closeModal();
  render();
  buildDeptFilters();
  toast('Request deleted','');
  saveRequestsToStorage();
}

// â”€â”€ MODAL â”€â”€
function openModal(id){
  const r = requests.find(x=>x.id===id);
  if(!r) return;
  const cfg = deptCfg(r.to);
  const fromCfg = deptCfg(r.from);
  const pClass = r.priority==='High'?'high':r.priority==='Medium'?'medium':'low';

  document.getElementById('m-id').textContent = `REQ-${String(r.id).padStart(3,'0')} - ${timeAgo(r.created)}`;
  document.getElementById('m-title').textContent = r.title;
  document.getElementById('m-pills').innerHTML = `
    <span class="tag" style="background:${fromCfg.bg};color:${fromCfg.color}">${r.from}</span>
    <span style="font-size:12px;color:var(--muted)">&rarr;</span>
    <span class="tag" style="background:${cfg.bg};color:${cfg.color}">${r.to}</span>
    <span class="priority-pill ${pClass}" style="margin-left:4px"><span class="priority-dot"></span>${r.priority}</span>`;
  document.getElementById('m-desc').textContent = r.desc;
  document.getElementById('m-grid').innerHTML = `
    <div class="modal-field"><div class="modal-field-label">Submitted by</div><div class="modal-field-val">${r.author}</div></div>
    <div class="modal-field"><div class="modal-field-label">Status</div><div class="modal-field-val">${r.status==='in-progress'?'In Progress':r.status==='done'?'Resolved':'Open'}</div></div>
    <div class="modal-field"><div class="modal-field-label">From</div><div class="modal-field-val">${r.from}</div></div>
    <div class="modal-field"><div class="modal-field-label">To</div><div class="modal-field-val">${r.to}</div></div>`;

  // If the viewer is the sending department, they should not be able to
  // start/mark/reopen their own request from the modal — only Delete.
  let footerHTML = `<button class="btn btn-danger" onclick="deleteReq(${r.id})">Delete</button><div style="flex:1"></div>`;
  if(!(selectedDepartment && selectedDepartment === r.from)){
    if(r.status==='open') footerHTML+=`<button class="btn btn-amber" onclick="moveStatus(${r.id},'in-progress');closeModal()">Start Request</button>`;
    if(r.status==='in-progress') footerHTML+=`<button class="btn btn-primary" onclick="moveStatus(${r.id},'done');closeModal()">Mark Resolved</button>`;
    if(r.status==='done') footerHTML+=`<button class="btn btn-ghost" onclick="moveStatus(${r.id},'open');closeModal()">Reopen</button>`;
  }
  document.getElementById('m-footer').innerHTML = footerHTML;

  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal(){document.getElementById('modal-overlay').classList.remove('open')}
function closeModalBg(e){if(e.target===document.getElementById('modal-overlay'))closeModal()}

// â”€â”€ DRAWER â”€â”€
function openDrawer(){
  populateSelects();
  document.getElementById('drawer-overlay').classList.add('open');
}
function closeDrawer(){document.getElementById('drawer-overlay').classList.remove('open')}
function closeDrawerIfBg(e){if(e.target===document.getElementById('drawer-overlay'))closeDrawer()}

function populateSelects(){
  ['f-from','f-to'].forEach(id=>{
    const wrapper = document.getElementById(id);
    wrapper.dataset.value = '';
    wrapper.querySelector('.custom-dropdown-selected').textContent = 'Select department';
    wrapper.querySelector('.custom-dropdown-options').innerHTML = DEPT_NAMES.map(d=>
      `<div class="custom-dropdown-option" data-value="${d}" onclick="selectDropdownOption('${id}', this)">${d}</div>`
    ).join('');
  });
  // Pre-fill From with current department
  if(selectedDepartment){
    const fromWrapper = document.getElementById('f-from');
    fromWrapper.dataset.value = selectedDepartment;
    fromWrapper.querySelector('.custom-dropdown-selected').textContent = selectedDepartment;
    const matchOpt = fromWrapper.querySelector(`.custom-dropdown-option[data-value="${selectedDepartment}"]`);
    if(matchOpt) matchOpt.classList.add('active');
  }
}

function toggleDropdown(id){
  const wrapper = document.getElementById(id);
  const isOpen = wrapper.classList.contains('open');
  closeAllDropdowns();
  if(!isOpen) wrapper.classList.add('open');
}

function selectDropdownOption(id, option){
  const wrapper = document.getElementById(id);
  wrapper.dataset.value = option.dataset.value;
  wrapper.querySelector('.custom-dropdown-selected').textContent = option.textContent;
  wrapper.querySelectorAll('.custom-dropdown-option').forEach(opt=>opt.classList.toggle('active', opt===option));
  wrapper.classList.remove('open');
  if(id==='sort-select') render();
}

function closeAllDropdowns(){
  document.querySelectorAll('.custom-dropdown.open').forEach(el=>el.classList.remove('open'));
}

document.addEventListener('click', e=>{ if(!e.target.closest('.custom-dropdown')) closeAllDropdowns(); });

function selectP(p){
  selectedPriority=p;
  document.getElementById('p-high').className='p-opt'+(p==='High'?' sel-high':'');
  document.getElementById('p-medium').className='p-opt'+(p==='Medium'?' sel-medium':'');
  document.getElementById('p-low').className='p-opt'+(p==='Low'?' sel-low':'');
}

function submitRequest(){
  const title=document.getElementById('f-title').value.trim();
  const desc=document.getElementById('f-desc').value.trim();
  const from=document.getElementById('f-from').dataset.value;
  const to=document.getElementById('f-to').dataset.value;
  const author=document.getElementById('f-author').value.trim();
  if(!title||!desc||!from||!to||!author){toast('Please fill in all fields','error');return}
  if(from===to){toast('From and To departments must be different','error');return}
  const request = {id:nextId++,title,desc,from,to,author,priority:selectedPriority,status:'open',created:new Date()};
  requests.unshift(request);
  recentlyUpdatedId = request.id;
  ['f-title','f-desc','f-author'].forEach(id=>document.getElementById(id).value='');
  selectP('High');
  closeDrawer();
  render();
  buildDeptFilters();
  toast(`Request submitted - REQ-${String(request.id).padStart(3,'0')}`,'success');
  saveRequestsToStorage();
  // Ask the server to send a Web Push to the RECEIVER's department (not the sender)
  try{ fetch('/notify', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'new', request }) }).catch(()=>{}); }catch(e){}
}

// â”€â”€ TOAST â”€â”€
function toast(msg,type=''){
  const el=document.createElement('div');
  el.className=`toast ${type}`;
  const icons={'success':'&#10003;','error':'&#10005;','warn':'&#9888;','':''};
  el.innerHTML=`<span class="toast-icon">${icons[type]||'&#9679;'}</span><span>${msg}</span>`;
  document.getElementById('toasts').appendChild(el);
  setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(16px)';el.style.transition='.25s ease';setTimeout(()=>el.remove(),300)},3000);
}

// â”€â”€ NOTIFICATIONS & SW â”€â”€
function notificationsSupported(){ return 'Notification' in window; }
function notificationsCanUseServiceWorker(){ return 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'); }

async function registerNotificationWorker(){
  if(!notificationsCanUseServiceWorker()){ updateNotificationButton(); return; }
  try{
    notificationRegistration = await navigator.serviceWorker.register('sw.js');
    notificationRegistration = await navigator.serviceWorker.ready;
    // Note: we do NOT call subscribeForPush() here because selectedDepartment
    // is null at startup. subscribeForPush() is called in selectDepartment()
    // so the subscription is always tagged with the correct department.
  }catch(err){ notificationRegistration = null; }
  updateNotificationButton();
}

function updateNotificationButton(){
  const button = document.getElementById('notify-btn');
  const label = document.getElementById('notify-label');
  if(!button || !label) return;
  button.classList.remove('is-on','is-blocked'); button.disabled = false;
  if(!notificationsSupported()){ button.disabled = true; label.textContent = 'Alerts Unavailable'; button.title = 'This browser does not support notifications'; return; }
  if(Notification.permission === 'granted'){ button.classList.add('is-on'); label.textContent = 'Alerts On'; button.title = 'Notifications are enabled'; return; }
  if(Notification.permission === 'denied'){ button.classList.add('is-blocked'); label.textContent = 'Alerts Blocked'; button.title = 'Enable notifications in browser settings'; return; }
  label.textContent = 'Enable Alerts'; button.title = 'Enable notifications';
}

// Helper: convert VAPID public key to UInt8Array for subscription
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getVapidPublicKey(){
  try{ const r = await fetch('/vapidPublicKey'); if(r.ok) return r.text(); }catch(e){ console.warn('Failed to fetch VAPID key', e); }
  return null;
}

async function subscribeForPush(){
  if(!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  try{
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if(!sub){
      const pubKey = await getVapidPublicKey();
      if(!pubKey) { console.warn('No VAPID public key available from server'); return null; }
      const applicationServerKey = urlBase64ToUint8Array(pubKey);
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    }
    // Always send subscription (and current department) to server so it stays in sync
    try{
      await fetch('/subscribe', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ subscription: sub, department: selectedDepartment || null }) });
    }catch(e){ console.warn('Failed to send subscription to server', e); }
    return sub;
  }catch(err){ console.error('subscribeForPush error', err); return null; }
}

async function updateSubscriptionDepartment(dept){
  if(!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try{
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if(!sub) return;
    await fetch('/subscribe', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ subscription: sub, department: dept }) });
  }catch(e){ console.warn('updateSubscriptionDepartment failed', e); }
}

async function unsubscribePush(){
  try{
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if(sub){ await fetch('/unsubscribe', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); }
  }catch(e){ console.warn('unsubscribePush failed', e); }
}

async function enableNotifications(){
  if(!notificationsSupported()){ toast('Notifications are not supported in this browser','error'); updateNotificationButton(); return 'unsupported'; }
  if(Notification.permission === 'default'){ await Notification.requestPermission(); }
  updateNotificationButton();
  if(Notification.permission === 'granted'){
    toast('Notifications enabled','success');
    // subscribeForPush reads selectedDepartment at call time — dept already set if user clicked after choosing dept
    try{ await subscribeForPush(); }catch(e){ console.warn('subscribeForPush', e); }
  }
  else if(Notification.permission === 'denied'){ toast('Notifications are blocked in browser settings','error'); }
  return Notification.permission;
}

async function notifyNewRequest(request){
  if(!notificationsSupported()) return;
  let permission = Notification.permission;
  if(permission === 'default'){ permission = await Notification.requestPermission(); updateNotificationButton(); }
  if(permission !== 'granted') return;
  const title = `New request: ${request.title}`;
  const options = { body: `${request.from} → ${request.to} | ${request.priority} priority`, icon: notificationIcon, badge: notificationIcon, tag: `request-${request.id}`, renotify: true, requireInteraction: true, data: { requestId: request.id } };
  if(notificationRegistration && notificationRegistration.showNotification){ notificationRegistration.showNotification(title, options); }
  else { const notif = new Notification(title, options); notif.onclick = () => { window.focus(); openModal(request.id); }; }
}

// Show a system notification for status changes (started / done)
async function notifyStatusChange(change){
  if(!notificationsSupported()) return;
  let permission = Notification.permission;
  if(permission === 'default'){ permission = await Notification.requestPermission(); updateNotificationButton(); }
  if(permission !== 'granted') return;
  const reqId = change.requestId || change.id || change.request?.id;
  const title = change.newStatus === 'in-progress' ? `Request started: ${change.title}` : change.newStatus === 'done' ? `Request resolved: ${change.title}` : `Update: ${change.title || ''}`;
  const body = change.newStatus === 'in-progress' ? `${change.to || change.changedBy} started your request` : change.newStatus === 'done' ? `${change.to || change.changedBy} has marked your request as resolved` : `${change.changedBy || ''} updated the request`;
  const options = { body, icon: notificationIcon, badge: notificationIcon, tag: `request-${reqId}`, renotify: true, requireInteraction: true, data: { requestId: reqId } };
  if(notificationRegistration && notificationRegistration.showNotification){ notificationRegistration.showNotification(title, options); }
  else { const notif = new Notification(title, options); notif.onclick = () => { window.focus(); if(reqId) openModal(reqId); }; }
}

function openRequestFromUrl(){
  const params = new URLSearchParams(window.location.search);
  const requestId = Number(params.get('request'));
  if(requestId){ openModal(requestId); params.delete('request'); const newUrl = `${location.pathname}${params.toString() ? '?'+params.toString() : ''}`; history.replaceState({}, '', newUrl); }
}

function handleServiceWorkerMessages(){
  if(!navigator.serviceWorker) return;
  navigator.serviceWorker.addEventListener('message', event => {
    if(event.data?.type === 'notification-click' && event.data.requestId){ openModal(event.data.requestId); }
  });
}

// â”€â”€ LOCALSTORAGE SYNC & DEPARTMENT SELECTOR â”€â”€
let pushBannerTimeout = null;

function saveRequestsToStorage(){
  try{ localStorage.setItem('lapo_requests', JSON.stringify(requests)); }
  catch(e){ console.error('Failed to save requests', e); }
}

function loadRequestsFromStorage(){
  try{
    const raw = localStorage.getItem('lapo_requests');
    if(!raw) return false;
    requests = JSON.parse(raw) || [];
    return true;
  }catch(e){ console.error('Failed to load requests', e); return false; }
}

function storageEventHandler(e){
  // Handle new/updated requests
  if(e.key === 'lapo_requests'){
    try{
      const oldArr = e.oldValue ? JSON.parse(e.oldValue) : [];
      const newArr = e.newValue ? JSON.parse(e.newValue) : [];
      const added = newArr.filter(n => !oldArr.some(o => o.id === n.id));
      requests = newArr;
      nextId = requests.length ? Math.max(...requests.map(r=>Number(r.id))) + 1 : 1;
      buildDeptFilters();
      render();
      // Notify receiver of new request (show in-page banner and system notification)
      if(added.length && selectedDepartment){
        added.forEach(r=>{
          if(r.to === selectedDepartment){
            showPushBanner(r, 'new');
            try{ notifyNewRequest(r); }catch(e){ console.warn('notifyNewRequest failed', e); }
          }
        });
      }
    }catch(err){ console.error('storage handler error', err); }
  }
  // Handle status change notifications - notify the original sender
  if(e.key === 'lapo_status_change' && e.newValue){
    try{
      const change = JSON.parse(e.newValue);
      if(!selectedDepartment || !change) return;
      // Notify sender when their request is picked up or resolved (banner + system notification)
      if(change.from === selectedDepartment && change.changedBy !== selectedDepartment){
        if(change.newStatus === 'in-progress'){
          showPushBanner(change, 'started');
          try{ notifyStatusChange(change); }catch(e){ console.warn('notifyStatusChange failed', e); }
        }
        if(change.newStatus === 'done'){
          showPushBanner(change, 'done');
          try{ notifyStatusChange(change); }catch(e){ console.warn('notifyStatusChange failed', e); }
        }
      }
    }catch(err){ console.error('status change handler error', err); }
  }
}

function showPushBanner(r, type='new'){
  const el = document.getElementById('push-banner'); if(!el) return;
  el.innerHTML = '';

  // Config per notification type
  const configs = {
    new: {
      label: 'New Request',
      icon: '📥',
      color: 'var(--g900)',
      accent: 'var(--gold)',
      meta: ()=>`From ${r.from} · ${r.priority} priority`,
      viewDept: r.to,   // receiver sees it as themselves
    },
    started: {
      label: 'Request Started',
      icon: '🔄',
      color: '#1a3a5c',
      accent: 'var(--amber)',
      meta: ()=>`${r.to || r.changedBy} has started working on your request`,
      viewDept: r.from, // sender switches to their own sent view
    },
    done: {
      label: 'Request Resolved',
      icon: '✅',
      color: '#0a3020',
      accent: 'var(--g500)',
      meta: ()=>`${r.to || r.changedBy} has marked your request as resolved`,
      viewDept: r.from,
    },
  };
  const cfg = configs[type] || configs.new;
  const title = r.title || 'Request update';

  el.style.setProperty('--push-bg', cfg.color);
  el.style.setProperty('--push-accent', cfg.accent);

  const inner = document.createElement('div'); inner.className = 'push-inner';

  // Left side
  const left = document.createElement('div'); left.className = 'push-left';
  const iconEl = document.createElement('div'); iconEl.className = 'push-icon-wrap'; iconEl.textContent = cfg.icon;
  const metaWrap = document.createElement('div'); metaWrap.className = 'push-meta-wrap';
  const labelEl = document.createElement('div'); labelEl.className = 'push-label'; labelEl.textContent = cfg.label;
  const titleEl = document.createElement('div'); titleEl.className = 'push-title'; titleEl.textContent = title;
  const metaEl = document.createElement('div'); metaEl.className = 'push-meta'; metaEl.textContent = cfg.meta();
  metaWrap.appendChild(labelEl); metaWrap.appendChild(titleEl); metaWrap.appendChild(metaEl);
  left.appendChild(iconEl); left.appendChild(metaWrap);

  // Actions
  const actions = document.createElement('div'); actions.className = 'push-actions';
  const viewBtn = document.createElement('button'); viewBtn.className = 'btn btn-primary'; viewBtn.textContent = 'View';
  viewBtn.onclick = ()=>{
    const targetDept = cfg.viewDept;
    if(targetDept){
      selectedDepartment = targetDept;
      try{ localStorage.setItem('lapo_selected_department', targetDept); }catch(e){}
      document.documentElement.classList.remove('dept-select-open');
      updateTopbarDept();
      buildDeptFilters();
      // If sender clicking, switch to sent view
      if(type === 'started' || type === 'done') setStatusView('sent', null, null);
      render();
      const reqId = r.id || r.requestId;
      if(reqId) openModal(reqId);
    }
    hidePushBanner();
  };
  const dismissBtn = document.createElement('button'); dismissBtn.className = 'btn btn-ghost'; dismissBtn.textContent = 'Dismiss'; dismissBtn.onclick = hidePushBanner;
  actions.appendChild(viewBtn); actions.appendChild(dismissBtn);

  inner.appendChild(left); inner.appendChild(actions);
  el.appendChild(inner);
  el.classList.add('show');
  if(pushBannerTimeout) clearTimeout(pushBannerTimeout);
  pushBannerTimeout = setTimeout(()=>hidePushBanner(), 6000);
}

function hidePushBanner(){ const el = document.getElementById('push-banner'); if(!el) return; el.classList.remove('show'); if(pushBannerTimeout) clearTimeout(pushBannerTimeout); pushBannerTimeout = null; }

function showDepartmentSelector(){
  const overlay = document.getElementById('dept-selector-overlay');
  populateDeptSelector();
  overlay.classList.add('open');
  // focus the first choice for keyboard users
  setTimeout(()=>{ const first = document.querySelector('#dept-grid .dept-card'); if(first) first.focus(); },120);
}

function handleSelectorBackdrop(e){
  // Only allow closing by clicking backdrop if a department is already selected
  if(e.target === document.getElementById('dept-selector-overlay') && selectedDepartment){
    document.getElementById('dept-selector-overlay').classList.remove('open');
  }
}

async function selectDepartment(name){
  selectedDepartment = name;
  localStorage.setItem('lapo_selected_department', name);
  document.getElementById('dept-selector-overlay').classList.remove('open');
  // remove the head-applied class that forced the overlay open on first load
  document.documentElement.classList.remove('dept-select-open');
  updateTopbarDept();
  buildDeptFilters();
  render();
  toast(`Viewing as ${name}`,'');
  // Register / update push subscription so the server can target this department.
  // subscribeForPush() creates the subscription if absent then sends dept to server.
  // updateSubscriptionDepartment() re-sends dept if a subscription already exists.
  if(Notification.permission === 'granted'){
    try{
      await subscribeForPush();          // creates sub with correct dept if new
      await updateSubscriptionDepartment(name); // re-tags existing sub with new dept
    }catch(e){ console.warn('push dept update failed', e); }
  }
}

function updateTopbarDept(){ const el = document.getElementById('top-dept-name'); if(!el) return; el.textContent = selectedDepartment || 'All Departments'; }

function populateDeptSelector(){
  const grid = document.getElementById('dept-grid'); if(!grid) return;
  grid.innerHTML = '';
  const iconMap = {
    'IT & Networking':'server',
    'Human Resources':'users',
    'Finance':'dollar-sign',
    'Procurement':'shopping-cart',
    'Operations':'settings',
    'Management':'briefcase',
    'Customer Service':'headphones',
    'Compliance':'shield-check',
    'Admin':'user-check'
  };
  DEPTS.forEach(d=>{
    const card = document.createElement('div');
    card.className = 'dept-card';
    card.setAttribute('role','button');
    card.setAttribute('tabindex','0');
    card.setAttribute('aria-label', `Select ${d.name} department`);
    card.onclick = ()=>selectDepartment(d.name);
    card.addEventListener('keydown', (ev)=>{ if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); selectDepartment(d.name); } });
    const dot = document.createElement('div'); dot.className = 'dept-card-dot'; dot.style.background = d.color;
    const icon = document.createElement('i'); icon.className = 'icon icon-' + (iconMap[d.name]||'briefcase');
    const name = document.createElement('div'); name.className = 'dept-card-name'; name.textContent = d.name;
    card.appendChild(dot); card.appendChild(icon); card.appendChild(name); grid.appendChild(card);
    if(selectedDepartment && selectedDepartment === d.name) card.classList.add('selected');
  });

  // add keyboard navigation once
  if(!grid.dataset.keysBound){
    grid.addEventListener('keydown', (e)=>{
      const cards = Array.from(grid.querySelectorAll('.dept-card'));
      const idx = cards.indexOf(document.activeElement);
      if(idx === -1) return;
      if(e.key === 'ArrowRight' || e.key === 'ArrowDown'){ e.preventDefault(); const next = cards[(idx+1)%cards.length]; next.focus(); }
      else if(e.key === 'ArrowLeft' || e.key === 'ArrowUp'){ e.preventDefault(); const prev = cards[(idx-1+cards.length)%cards.length]; prev.focus(); }
      else if(e.key === 'Home'){ e.preventDefault(); cards[0].focus(); }
      else if(e.key === 'End'){ e.preventDefault(); cards[cards.length-1].focus(); }
    });
    grid.dataset.keysBound = 'true';
  }

  // focus styling helpers
  grid.querySelectorAll('.dept-card').forEach(c=>{
    c.addEventListener('focus', ()=>c.classList.add('focused'));
    c.addEventListener('blur', ()=>c.classList.remove('focused'));
  });
}

// â”€â”€ MICRO INTERACTIONS â”€â”€
function enhanceMicroInteractions(){
  document.querySelectorAll('button,.tab-btn,.nav-item,.dept-item,.p-opt').forEach(el=>{
    if(el.dataset.tapBound) return;
    el.dataset.tapBound = 'true';
    el.addEventListener('pointerdown', ()=>{ el.classList.remove('tap-feedback'); void el.offsetWidth; el.classList.add('tap-feedback'); });
    el.addEventListener('animationend', ()=>el.classList.remove('tap-feedback'));
  });
  if(!finePointer.matches) return;
  document.querySelectorAll('.req-card').forEach(card=>{
    if(card.dataset.tiltBound) return;
    card.dataset.tiltBound = 'true';
    card.addEventListener('pointermove', e=>{
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      card.style.setProperty('--tilt-x', `${(0.5 - y) * 3.5}deg`);
      card.style.setProperty('--tilt-y', `${(x - 0.5) * 4.5}deg`);
    });
    card.addEventListener('pointerleave', ()=>{ card.style.setProperty('--tilt-x','0deg'); card.style.setProperty('--tilt-y','0deg'); });
  });
}

function pulseRecentlyUpdatedCard(){ if(!recentlyUpdatedId) return; const card = document.querySelector(`[data-request-id="${recentlyUpdatedId}"]`); recentlyUpdatedId = null; if(!card) return; requestAnimationFrame(()=>{ card.classList.add('just-updated'); setTimeout(()=>card.classList.remove('just-updated'),750); }); }

// â”€â”€ KEYBOARD â”€â”€
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ closeModal(); closeDrawer(); if(selectedDepartment) { document.getElementById('dept-selector-overlay').classList.remove('open'); } } });

// ── INIT ──
populateDeptSelector();
const loaded = loadRequestsFromStorage();
if(!loaded && DEMO_MODE){ seed(); saveRequestsToStorage(); }
nextId = requests.length ? Math.max(...requests.map(r=>Number(r.id))) + 1 : 1;
// Always show department selector on every fresh page load
selectedDepartment = null;
localStorage.removeItem('lapo_selected_department');
showDepartmentSelector();
buildDeptFilters();
render();
registerNotificationWorker();
handleServiceWorkerMessages();
openRequestFromUrl();
updateNotificationButton();
window.addEventListener('storage', storageEventHandler);
