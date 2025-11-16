// app.js - localStorage prototype (separated files)
function $(id){ return document.getElementById(id); }
const DB = { users: "oems_users", events: "oems_events", tickets: "oems_tickets" };

function load(key){ try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch(e) { return []; } }
function save(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
function id(pref='id'){ return pref + "_" + Math.random().toString(36).slice(2,9); }

let currentUser = null;

/* ----- default seed (merge-safe) ----- */
function initDefaults(){
  let users = load(DB.users);
  if(!users || users.length === 0){
    users = [
      { id:id('u'), name:'Admin', email:'admin@oems.test', password:'admin', role:'admin' },
      { id:id('u'), name:'Organizer', email:'org@oems.test', password:'org', role:'organizer' },
      { id:id('u'), name:'Attendee', email:'att@oems.test', password:'att', role:'attendee' }
    ];
    save(DB.users, users);
  }

  const defaultEvents = [
    { title:"AI & Cloud Tech Conference 2025", category:"conference", description:"Two-day conference on AI & Cloud with hands-on labs.", start:"2025-12-10T09:00", end:"2025-12-11T18:00", location:"Bengaluru International Convention Centre", price:1499, qty:500, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Advanced React Workshop", category:"workshop", description:"One-day intensive workshop on React best practices.", start:"2025-11-25T10:00", end:"2025-11-25T17:00", location:"Online - Zoom", price:799, qty:80, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Startup Founders Meetup", category:"meetup", description:"Networking for founders and mentors.", start:"2025-12-18T18:30", end:"2025-12-18T21:00", location:"The Hive, Kolkata", price:299, qty:120, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Cybersecurity Summit — Protecting Modern Apps", category:"conference", description:"Talks on app security & incident response.", start:"2026-01-22T09:30", end:"2026-01-22T17:00", location:"Mumbai Tech Park", price:999, qty:350, approved:false, active:true, createdBy:"org@oems.test" },
    { title:"Indie Music Open Mic Night", category:"meetup", description:"Live indie performances.", start:"2026-01-10T19:00", end:"2026-01-10T22:00", location:"Blue Note Cafe, Pune", price:199, qty:200, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"48h Cloud Hackathon", category:"hackathon", description:"Build cloud-native solutions in 48 hours.", start:"2026-02-14T10:00", end:"2026-02-16T18:00", location:"IIT Kharagpur - Innovation Centre", price:499, qty:150, approved:false, active:true, createdBy:"org@oems.test" },
    { title:"Growth Marketing Webinar: 2026 Playbook", category:"webinar", description:"Webinar on growth & CRO.", start:"2026-02-05T16:00", end:"2026-02-05T17:30", location:"Online - Webinar", price:149, qty:1000, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Design & UX Expo 2026", category:"expo", description:"Exhibition of UX case studies & demos.", start:"2026-03-05T10:00", end:"2026-03-05T17:00", location:"Delhi Design Hub", price:699, qty:300, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Tech Leaders Networking Breakfast", category:"networking", description:"Breakfast for engineering leaders.", start:"2025-12-03T08:00", end:"2025-12-03T10:00", location:"The Lalit, Kolkata", price:999, qty:60, approved:true, active:true, createdBy:"org@oems.test" },
    { title:"Data Science Bootcamp — Foundations to Deployment", category:"bootcamp", description:"Five-day hands-on training.", start:"2026-03-10T09:00", end:"2026-03-14T17:00", location:"Chennai Campus + Online", price:5999, qty:40, approved:false, active:true, createdBy:"org@oems.test" }
  ];

  let evs = load(DB.events) || [];
  const titles = new Set(evs.map(e => e && e.title ? e.title : ''));
  let added = 0;
  defaultEvents.forEach(d=>{
    if(!titles.has(d.title)){
      evs.push(Object.assign({}, d, { id: id('evt') }));
      added++;
    }
  });
  if(added > 0) save(DB.events, evs);
  if(!localStorage.getItem(DB.tickets)) save(DB.tickets, []);
}
initDefaults();

/* ----- UI helpers & rendering ----- */
function formatDateTime(dt){ try { return new Date(dt).toLocaleString(); } catch(e){ return dt; } }

function getFilteredEvents(){
  let evs = load(DB.events) || [];
  const q = ($('searchKeyword')?.value || '').trim().toLowerCase();
  const date = $('filterDate')?.value || '';
  const category = $('filterRole')?.value || '';
  evs = evs.filter(e => e.active);
  if(q) evs = evs.filter(e => (e.title + ' ' + (e.description||'') + ' ' + (e.location||'')).toLowerCase().includes(q));
  if(date) evs = evs.filter(e => e.start && e.start.startsWith(date));
  if(category) evs = evs.filter(e => e.category === category);
  evs.sort((a,b) => new Date(a.start) - new Date(b.start));
  return evs;
}

function renderEvents(){
  const wrap = $('leftPanel');
  wrap.innerHTML = `<h3>Events</h3><div class="small">Browse and book events</div>`;
  const events = getFilteredEvents();
  const listWrap = document.createElement('div'); listWrap.style.marginTop = '12px';
  if(events.length === 0){
    const msg = document.createElement('div'); msg.className = 'small'; msg.textContent = 'No events match your search criteria.'; listWrap.appendChild(msg);
  } else {
    events.forEach(e=>{
      const ev = document.createElement('div'); ev.className = 'event';
      const left = document.createElement('div'); left.className = 'meta';
      left.innerHTML = `<strong>${e.title}</strong><div class="small">${e.category} • ${formatDateTime(e.start)} • ${e.location}</div><div class="small">${e.description}</div>`;
      const right = document.createElement('div'); right.style.textAlign = 'right';
      right.innerHTML = `<div class="small">₹${e.price} • ${e.qty} tickets</div>`;
      const controls = document.createElement('div'); controls.className = 'controls';
      const view = document.createElement('button'); view.textContent='View'; view.onclick = ()=> viewEvent(e.id); controls.appendChild(view);
      if(currentUser && currentUser.role === 'attendee'){ const book = document.createElement('button'); book.textContent='Book'; book.onclick = ()=> bookFlow(e.id); controls.appendChild(book); }
      if(currentUser && currentUser.role === 'organizer' && currentUser.email === e.createdBy){ const edit = document.createElement('button'); edit.textContent='Edit'; edit.onclick = ()=> editEvent(e.id); controls.appendChild(edit); }
      if(currentUser && currentUser.role === 'admin'){ const approve = document.createElement('button'); approve.textContent = e.approved ? 'Unapprove' : 'Approve'; approve.onclick = ()=> { toggleApprove(e.id); renderAll(); }; controls.appendChild(approve); }
      right.appendChild(controls);
      ev.appendChild(left); ev.appendChild(right); listWrap.appendChild(ev);
    });
  }
  wrap.appendChild(listWrap);
}

/* tickets */
function renderTickets(){
  const wrap = $('ticketsList');
  wrap.innerHTML = '';
  if(!currentUser){ wrap.innerHTML = '<div class="small">Login to view tickets.</div>'; return; }
  const tickets = (load(DB.tickets) || []).filter(t => t.owner === currentUser.email);
  if(tickets.length === 0){ wrap.innerHTML = '<div class="small">No tickets yet</div>'; return; }
  tickets.forEach(t => {
    const row = document.createElement('div'); row.className = 'ticket';
    const info = document.createElement('div');
    info.innerHTML = `<strong>${t.eventTitle || t.eventId}</strong><div class="small">Ticket: ${t.id}</div>`;
    const dl = document.createElement('button'); dl.textContent = 'Download'; dl.onclick = ()=> alert('Download simulated');
    row.appendChild(info); row.appendChild(dl); wrap.appendChild(row);
  });
}

/* auth area */
function renderAuthArea(){
  const wrap = $('authArea'); wrap.innerHTML = '';
  if(!currentUser){
    const btn = document.createElement('button'); btn.textContent = 'Login / Register'; btn.onclick = openAuthDialog; wrap.appendChild(btn);
  } else {
    const info = document.createElement('div'); info.className = 'small'; info.innerHTML = `<strong>${currentUser.name}</strong> <span class="pill">${currentUser.role}</span>`;
    const out = document.createElement('button'); out.textContent = 'Logout'; out.style.marginLeft = '10px'; out.onclick = ()=>{ currentUser = null; renderAll(); };
    wrap.appendChild(info); wrap.appendChild(out);
  }
}

function openAuthDialog(){
  const modal = document.createElement('div'); modal.style='position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;';
  modal.innerHTML = `<div class="card" style="min-width:320px;padding:14px;">
    <h3>Login / Register</h3>
    <label>Email<input id="authEmail" /></label>
    <label>Password<input id="authPass" type="password" /></label>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button id="authLogin">Login</button>
      <button id="authReg">Register</button>
      <button id="authClose">Close</button>
    </div>
    <div class="small" style="margin-top:8px;color:#666">Seeded: org@oems.test / org (organizer) — admin@oems.test / admin</div>
  </div>`;
  document.body.appendChild(modal);
  document.getElementById('authClose').onclick = ()=> modal.remove();
  document.getElementById('authReg').onclick = ()=>{
    const email = document.getElementById('authEmail').value.trim(); const pass = document.getElementById('authPass').value;
    if(!email || !pass) return alert('Email & password required');
    const users = load(DB.users) || []; if(users.find(u=>u.email===email)) return alert('Already registered');
    users.push({ id:id('u'), name:email.split('@')[0], email, password:pass, role:'attendee' }); save(DB.users, users); alert('Registered — please login');
  };
  document.getElementById('authLogin').onclick = ()=>{
    const email = document.getElementById('authEmail').value.trim(); const pass = document.getElementById('authPass').value;
    const users = load(DB.users) || []; const found = users.find(u=>u.email===email && u.password===pass);
    if(!found) return alert('Invalid credentials');
    currentUser = { id:found.id, name:found.name, email:found.email, role:found.role }; modal.remove(); renderAll();
  };
}

/* create / edit / book */
function resetCreateBtn(){ const btn = $('createEventBtn'); if(btn) btn.textContent = 'Create Event'; if(btn) btn.onclick = createEvent; if($('evtTitle')) $('evtTitle').value=''; if($('evtCategory')) $('evtCategory').value='conference'; if($('evtDesc')) $('evtDesc').value=''; if($('evtStart')) $('evtStart').value=''; if($('evtEnd')) $('evtEnd').value=''; if($('evtLocation')) $('evtLocation').value=''; if($('evtPrice')) $('evtPrice').value=0; if($('evtQty')) $('evtQty').value=50; }

function createEvent(){
  if(!currentUser || (currentUser.role !== 'organizer' && currentUser.role !== 'admin')){ return alert('Only organizers (or admin) can create events.'); }
  const title = ($('evtTitle')?.value||'').trim(); const start = ($('evtStart')?.value||'').trim();
  if(!title || !start) return alert('Title and start required.');
  const evs = load(DB.events) || [];
  const ev = { id:id('evt'), title, category:$('evtCategory')?.value||'conference', description:$('evtDesc')?.value||'', start, end:$('evtEnd')?.value||'', location:$('evtLocation')?.value||'', price:Number($('evtPrice')?.value)||0, qty:Number($('evtQty')?.value)||0, createdBy: currentUser.email, approved: currentUser.role === 'admin', active:true };
  evs.push(ev); save(DB.events, evs); alert('Event created' + (ev.approved ? '' : ' (pending admin approval)')); resetCreateBtn(); renderAll();
}

function editEvent(evtId){
  const evs = load(DB.events) || []; const ev = evs.find(x=>x.id===evtId); if(!ev) return alert('Event not found.');
  $('evtTitle').value = ev.title; $('evtCategory').value = ev.category; $('evtDesc').value = ev.description; $('evtStart').value = ev.start; $('evtEnd').value = ev.end; $('evtLocation').value = ev.location; $('evtPrice').value = ev.price; $('evtQty').value = ev.qty;
  const btn = $('createEventBtn'); btn.textContent = 'Update Event'; btn.onclick = function(){ if(!currentUser || (currentUser.role !== 'organizer' && currentUser.role !== 'admin')){ alert('Only organizer/admin can update.'); resetCreateBtn(); return; } ev.title = $('evtTitle').value.trim(); ev.category = $('evtCategory').value; ev.description = $('evtDesc').value.trim(); ev.start = $('evtStart').value; ev.end = $('evtEnd').value; ev.location = $('evtLocation').value.trim(); ev.price = Number($('evtPrice').value)||0; ev.qty = Number($('evtQty').value)||0; save(DB.events, evs); alert('Event updated.'); resetCreateBtn(); renderAll(); };
}

function viewEvent(evtId){ const ev = (load(DB.events)||[]).find(x=>x.id===evtId); if(!ev) return alert('Event not found'); const modal = document.createElement('div'); modal.style='position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;'; modal.innerHTML = `<div class="card" style="max-width:720px;padding:18px;"><h2 style="margin:0">${ev.title}</h2><div class="small">${ev.category} • ${ev.location}</div><p class="small" style="margin-top:10px">${ev.description}</p><div class="small">Start: ${formatDateTime(ev.start)}</div><div class="small">End: ${formatDateTime(ev.end)}</div><div style="margin-top:12px"><button id="modalClose">Close</button></div></div>`; document.body.appendChild(modal); $('modalClose').onclick = ()=> modal.remove(); }

function bookFlow(evtId){
  if(!currentUser){ if(confirm('Please login/register to book. Open login?')) openAuthDialog(); return; }
  const evs = load(DB.events); const ev = evs.find(x=>x.id===evtId); if(!ev) return alert('Event not found.'); if(!ev.approved) return alert('Event not approved.'); if(!ev.active) return alert('Event inactive.'); const qtyStr = prompt(`How many tickets? (available ${ev.qty})`, '1'); if(qtyStr===null) return; const qty = Number(qtyStr); if(!Number.isInteger(qty) || qty<=0) return alert('Invalid qty'); if(qty>ev.qty) return alert('Not enough tickets'); if(!confirm(`Simulated payment ₹${ev.price * qty} — proceed?`)) return; const tickets = load(DB.tickets) || []; for(let i=0;i<qty;i++){ tickets.push({ id:id('tkt'), eventId: ev.id, owner: currentUser.email, buyerName: currentUser.name || currentUser.email, price: ev.price, eventTitle: ev.title }); } ev.qty -= qty; save(DB.tickets, tickets); save(DB.events, evs); alert('Booking successful.'); renderAll();
}

function toggleApprove(evtId){ const evs = load(DB.events); const e = evs.find(x=>x.id===evtId); if(!e) return; e.approved = !e.approved; save(DB.events, evs); }

function formatDateTime(dt){ try { return new Date(dt).toLocaleString(); } catch(e){ return dt; } }

/* Filters wiring */
if($('applyFilters')) $('applyFilters').addEventListener('click', renderAll);
if($('clearFilters')) $('clearFilters').addEventListener('click', ()=>{ if($('searchKeyword')) $('searchKeyword').value=''; if($('filterDate')) $('filterDate').value=''; if($('filterRole')) $('filterRole').value=''; renderAll(); });
if($('searchKeyword')) $('searchKeyword').addEventListener('input', renderAll);
if($('filterDate')) $('filterDate').addEventListener('change', renderAll);
if($('filterRole')) $('filterRole').addEventListener('change', renderAll);

/* Create/reset */
if($('createEventBtn')) $('createEventBtn').addEventListener('click', createEvent);
if($('resetCreateBtn')) $('resetCreateBtn').addEventListener('click', resetCreateBtn);

function renderAll(){ renderAuthArea(); renderEvents(); renderTickets(); }

document.addEventListener('DOMContentLoaded', renderAll);
