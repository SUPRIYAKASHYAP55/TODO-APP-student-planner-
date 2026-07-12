/* ============ "Backend": localStorage-driven data layer ============ */
const DB = {
  load(key, fallback){ try{ const v = JSON.parse(localStorage.getItem(key)); return v || fallback; }catch(e){ return fallback; } },
  save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
};

const SUBJECT_COLORS = ['#4A5FE0','#8B5CF6','#14B8A6','#F5A524','#F43F7E','#38BDF8','#84A94C','#FF6B5E'];

let subjects = DB.load('cw_subjects', [
  { id:'s1', name:'Calculus II', color:'#4A5FE0' },
  { id:'s2', name:'Organic Chemistry', color:'#F5A524' },
  { id:'s3', name:'World Literature', color:'#8B5CF6' },
]);

let tasks = DB.load('cw_tasks', [
  { id:crypto.randomUUID(), title:'Problem set 6 — related rates', subject:'s1', due: offsetDate(1), priority:'high', notes:'Questions 4–12, show all work.', completed:false },
  { id:crypto.randomUUID(), title:'Lab report: esterification', subject:'s2', due: offsetDate(-1), priority:'high', notes:'', completed:false },
  { id:crypto.randomUUID(), title:'Read Ch. 9 — “Beloved”', subject:'s3', due: offsetDate(3), priority:'med', notes:'Bring discussion notes to seminar.', completed:false },
  { id:crypto.randomUUID(), title:'Review integration by parts', subject:'s1', due: offsetDate(0), priority:'low', notes:'', completed:true },
]);

function offsetDate(days){
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}
function persist(){ DB.save('cw_subjects', subjects); DB.save('cw_tasks', tasks); }

/* ============ State ============ */
let activeFilter = 'all';
let activeSubject = null;
let searchTerm = '';
let priorityFilter = 'all';
let sortMode = 'date';
let editingId = null;

/* ============ Init ============ */
document.getElementById('todayDate').textContent = new Date().toLocaleDateString(undefined,{weekday:'long', month:'long', day:'numeric'});

function todayStr(){ return new Date().toISOString().slice(0,10); }

function renderSubjectSelect(){
  const sel = document.getElementById('taskSubject');
  sel.innerHTML = subjects.map(s=>`<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
}

function renderColorSwatches(selected){
  const wrap = document.getElementById('colorSwatches');
  wrap.innerHTML = SUBJECT_COLORS.map(c=>
    `<div class="subject-swatch ${c===selected?'selected':''}" style="background:${c}" data-color="${c}"></div>`
  ).join('');
  wrap.querySelectorAll('.subject-swatch').forEach(el=>{
    el.addEventListener('click', ()=>{
      wrap.querySelectorAll('.subject-swatch').forEach(s=>s.classList.remove('selected'));
      el.classList.add('selected');
    });
  });
}

function renderSidebarSubjects(){
  const wrap = document.getElementById('subjectList');
  wrap.innerHTML = subjects.map(s=>{
    const count = tasks.filter(t=>t.subject===s.id && !t.completed).length;
    return `<div class="subject-row ${activeSubject===s.id?'active':''}" data-id="${s.id}">
      <span class="subject-dot" style="background:${s.color}"></span>
      <span>${escapeHtml(s.name)}</span>
      <span class="count">${count}</span>
    </div>`;
  }).join('');
  wrap.querySelectorAll('.subject-row').forEach(row=>{
    row.addEventListener('click', ()=>{
      const id = row.dataset.id;
      activeSubject = activeSubject === id ? null : id;
      render();
    });
  });
}

function subjectById(id){ return subjects.find(s=>s.id===id); }

function escapeHtml(str){
  return (str||'').replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function isOverdue(t){ return !t.completed && t.due && t.due < todayStr(); }
function isToday(t){ return t.due === todayStr(); }

function filteredTasks(){
  let list = tasks.slice();

  if(activeSubject) list = list.filter(t=>t.subject===activeSubject);

  if(activeFilter==='today') list = list.filter(t=>isToday(t) && !t.completed);
  else if(activeFilter==='upcoming') list = list.filter(t=>!t.completed && t.due > todayStr());
  else if(activeFilter==='overdue') list = list.filter(isOverdue);
  else if(activeFilter==='done') list = list.filter(t=>t.completed);

  if(priorityFilter!=='all') list = list.filter(t=>t.priority===priorityFilter);

  if(searchTerm){
    const q = searchTerm.toLowerCase();
    list = list.filter(t=> t.title.toLowerCase().includes(q) || (t.notes||'').toLowerCase().includes(q));
  }

  const order = {high:0, med:1, low:2};
  if(sortMode==='date') list.sort((a,b)=> (a.due||'9999').localeCompare(b.due||'9999'));
  else list.sort((a,b)=> order[a.priority]-order[b.priority]);

  return list;
}

function fmtDate(iso){
  if(!iso) return 'No date';
  const d = new Date(iso+'T00:00:00');
  return d.toLocaleDateString(undefined,{month:'short', day:'numeric'});
}

function renderTasks(){
  const list = filteredTasks();
  const grid = document.getElementById('taskGrid');
  const empty = document.getElementById('emptyState');

  if(list.length===0){
    grid.innerHTML = '';
    empty.classList.remove('d-none');
    return;
  }
  empty.classList.add('d-none');

  grid.innerHTML = list.map(t=>{
    const subj = subjectById(t.subject) || {name:'General', color:'#8A8F98'};
    const overdue = isOverdue(t);
    const priorityLabel = {high:'High', med:'Medium', low:'Low'}[t.priority];
    return `
    <div class="task-card ${t.completed?'done':''}" data-id="${t.id}">
      <span class="task-tab" style="background:${subj.color}">${escapeHtml(subj.name)}</span>
      <div class="task-actions">
        <button class="icon-btn edit-btn" title="Edit"><i class="bi bi-pencil"></i></button>
        <button class="icon-btn del-btn" title="Delete"><i class="bi bi-trash3"></i></button>
      </div>
      <div class="task-top">
        <div class="chk ${t.completed?'checked':''}"><i class="bi bi-check-lg" style="font-size:.7rem; ${t.completed?'':'display:none;'}"></i></div>
        <div class="task-title">${escapeHtml(t.title)}</div>
      </div>
      ${t.notes ? `<div class="task-notes">${escapeHtml(t.notes)}</div>` : '<div class="mb-2"></div>'}
      <div class="task-meta">
        <span class="pill pill-due ${overdue?'overdue':''}"><i class="bi bi-calendar3"></i> ${fmtDate(t.due)}</span>
        <span class="pill pill-priority-${t.priority}">${priorityLabel}</span>
      </div>
    </div>`;
  }).join('');

  grid.querySelectorAll('.chk').forEach(el=>{
    el.addEventListener('click', ()=>{
      const id = el.closest('.task-card').dataset.id;
      const t = tasks.find(x=>x.id===id);
      t.completed = !t.completed;
      persist(); render();
    });
  });
  grid.querySelectorAll('.del-btn').forEach(el=>{
    el.addEventListener('click', ()=>{
      const id = el.closest('.task-card').dataset.id;
      tasks = tasks.filter(x=>x.id!==id);
      persist(); render();
    });
  });
  grid.querySelectorAll('.edit-btn').forEach(el=>{
    el.addEventListener('click', ()=>{
      const id = el.closest('.task-card').dataset.id;
      openEditModal(id);
    });
  });
}

function renderStats(){
  const total = tasks.length;
  const done = tasks.filter(t=>t.completed).length;
  const overdue = tasks.filter(isOverdue).length;
  const pending = total - done;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statPending').textContent = pending;
  document.getElementById('statOverdue').textContent = overdue;
  document.getElementById('statDone').textContent = done;

  document.getElementById('cnt-all').textContent = total;
  document.getElementById('cnt-today').textContent = tasks.filter(t=>isToday(t)&&!t.completed).length;
  document.getElementById('cnt-upcoming').textContent = tasks.filter(t=>!t.completed && t.due>todayStr()).length;
  document.getElementById('cnt-overdue').textContent = overdue;
  document.getElementById('cnt-done').textContent = done;
}

function render(){
  renderSidebarSubjects();
  renderStats();
  renderTasks();
}

/* ============ Nav filter buttons ============ */
document.querySelectorAll('.nav-tab').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.nav-tab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    render();
  });
});

document.getElementById('searchInput').addEventListener('input', e=>{ searchTerm = e.target.value; renderTasks(); });
document.getElementById('priorityFilter').addEventListener('change', e=>{ priorityFilter = e.target.value; renderTasks(); });
document.getElementById('sortDate').addEventListener('click', ()=>{ sortMode='date'; document.getElementById('sortDate').classList.add('active'); document.getElementById('sortPriority').classList.remove('active'); renderTasks(); });
document.getElementById('sortPriority').addEventListener('click', ()=>{ sortMode='priority'; document.getElementById('sortPriority').classList.add('active'); document.getElementById('sortDate').classList.remove('active'); renderTasks(); });

/* ============ Task modal ============ */
const taskModalEl = document.getElementById('taskModal');
const taskModal = new bootstrap.Modal(taskModalEl);

document.getElementById('openAddBtn').addEventListener('click', ()=>{
  editingId = null;
  document.getElementById('modalTitle').textContent = 'New task';
  document.getElementById('taskId').value = '';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDue').value = todayStr();
  document.getElementById('taskNotes').value = '';
  document.getElementById('pMed').checked = true;
  renderSubjectSelect();
});

function openEditModal(id){
  const t = tasks.find(x=>x.id===id);
  if(!t) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit task';
  renderSubjectSelect();
  document.getElementById('taskId').value = t.id;
  document.getElementById('taskTitle').value = t.title;
  document.getElementById('taskSubject').value = t.subject;
  document.getElementById('taskDue').value = t.due;
  document.getElementById('taskNotes').value = t.notes || '';
  document.getElementById('p'+t.priority.charAt(0).toUpperCase()+t.priority.slice(1)).checked = true;
  taskModal.show();
}

document.getElementById('saveTaskBtn').addEventListener('click', ()=>{
  const title = document.getElementById('taskTitle').value.trim();
  if(!title){ document.getElementById('taskTitle').focus(); return; }
  const subject = document.getElementById('taskSubject').value;
  const due = document.getElementById('taskDue').value;
  const notes = document.getElementById('taskNotes').value.trim();
  const priority = document.querySelector('input[name="priority"]:checked').value;

  if(editingId){
    const t = tasks.find(x=>x.id===editingId);
    Object.assign(t, {title, subject, due, notes, priority});
  } else {
    tasks.push({ id:crypto.randomUUID(), title, subject, due, notes, priority, completed:false });
  }
  persist();
  taskModal.hide();
  render();
});

/* ============ Subject modal ============ */
const subjectModal = new bootstrap.Modal(document.getElementById('subjectModal'));
document.getElementById('addSubjectBtn').addEventListener('click', ()=>{
  document.getElementById('subjectName').value = '';
  renderColorSwatches(SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length]);
  subjectModal.show();
});
document.getElementById('saveSubjectBtn').addEventListener('click', ()=>{
  const name = document.getElementById('subjectName').value.trim();
  if(!name) return;
  const color = document.querySelector('.subject-swatch.selected')?.dataset.color || SUBJECT_COLORS[0];
  subjects.push({ id:crypto.randomUUID(), name, color });
  persist();
  subjectModal.hide();
  render();
});

/* ============ Boot ============ */
persist();
render();
