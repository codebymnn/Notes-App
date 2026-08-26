// Notes App — Card Catalog
(function(){
  const STORAGE_KEY = 'notes-app-v1';
  const qs = (s) => document.querySelector(s);
  const qsa = (s) => Array.from(document.querySelectorAll(s));

  const form = qs('.note-form');
  const titleInput = qs('.note-title');
  const contentInput = qs('.note-content');
  const submitBtn = qs('.stamp-btn');
  const cancelBtn = qs('.cancel-btn');
  const titleError = qs('.title-error');
  const contentError = qs('.content-error');
  const notesGrid = qs('#notesGrid');
  const searchInput = qs('.search-input');

  let notes = [];
  let editingId = null;
  let lastSavedId = null;

  function loadNotes(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return [];
      const parsed = JSON.parse(raw);
      if(!Array.isArray(parsed)) return [];
      return parsed;
    }catch(e){
      console.warn('notes load failed, resetting to empty', e);
      return [];
    }
  }

  function saveNotes(){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    }catch(e){console.error('save failed', e)}
  }

  function formatEdited(iso){
    try{
      const d = new Date(iso);
      const opts = { month:'short', day:'numeric' };
      const datePart = d.toLocaleDateString(undefined, opts);
      const timePart = d.toLocaleTimeString(undefined, {hour:'2-digit',minute:'2-digit'});
      return `Edited ${datePart}, ${timePart}`;
    }catch(e){return 'Edited —'}
  }

  function clearErrors(){titleError.textContent='';contentError.textContent=''}

  function validate(){
    clearErrors();
    const t = titleInput.value.trim();
    const c = contentInput.value.trim();
    let ok = true;
    if(!t){titleError.textContent='A title helps you find this later';ok=false}
    if(!c){contentError.textContent='Empty notes don\'t get filed';ok=false}
    return ok;
  }

  function setFormMode(editing){
    if(editing){
      submitBtn.textContent='Update Note';
      cancelBtn.hidden = false;
    } else {
      submitBtn.textContent='File Note';
      cancelBtn.hidden = true;
      editingId = null;
    }
  }

  function resetForm(){
    form.reset();
    clearErrors();
    setFormMode(false);
  }

  function render(){
    const q = searchInput.value.trim().toLowerCase();
    const filtered = notes.filter(n=>{
      if(!q) return true;
      return (n.title||'').toLowerCase().includes(q) || (n.content||'').toLowerCase().includes(q);
    });

    notesGrid.innerHTML = '';

    if(filtered.length === 0){
      const empty = document.createElement('div');
      empty.className = 'card empty-card';
      empty.textContent = q ? 'No notes match your search' : 'No notes yet — file your first one above';
      notesGrid.appendChild(empty);
      return;
    }

    filtered.forEach(note=>{
      const card = document.createElement('article');
      card.className = 'card card-note';
      card.dataset.id = note.id;

      const head = document.createElement('div');
      head.className = 'note-head';

      const titleEl = document.createElement('h3');
      titleEl.className = 'note-title-display';
      titleEl.textContent = note.title;

      const controls = document.createElement('div');
      controls.className = 'note-controls';

      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn edit-btn';
      editBtn.type = 'button';
      editBtn.title = 'Edit note';
      editBtn.textContent = '✎';
      editBtn.addEventListener('click', ()=>{loadForEdit(note.id)});

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'icon-btn delete-btn';
      deleteBtn.type = 'button';
      deleteBtn.title = 'Delete note';
      deleteBtn.textContent = '🗑';

      // inline confirm state
      deleteBtn.addEventListener('click', ()=>{
        if(deleteBtn.dataset.confirm === 'true'){
          notes = notes.filter(n=>n.id !== note.id);
          saveNotes();
          render();
          return;
        }
        deleteBtn.dataset.confirm = 'true';
        const prev = deleteBtn.textContent;
        deleteBtn.textContent = 'Confirm?';
        deleteBtn.classList.add('confirm');
        const t = setTimeout(()=>{
          deleteBtn.dataset.confirm = '';
          deleteBtn.textContent = prev;
          deleteBtn.classList.remove('confirm');
        },3000);
      });

      controls.appendChild(editBtn);
      controls.appendChild(deleteBtn);

      head.appendChild(titleEl);
      head.appendChild(controls);

      const contentEl = document.createElement('p');
      contentEl.className = 'note-content-display';
      contentEl.textContent = note.content;

      const stamp = document.createElement('div');
      stamp.className = 'stamp';
      stamp.textContent = formatEdited(note.updatedAt);

      card.appendChild(head);
      card.appendChild(contentEl);
      card.appendChild(stamp);

      // flash animation when recently saved
      if(lastSavedId && lastSavedId === note.id){
        stamp.classList.add('flash');
        const remove = ()=>{stamp.classList.remove('flash');stamp.removeEventListener('transitionend', remove)};
        // fallback timeout if reduced-motion prevents transitionend
        setTimeout(()=>stamp.classList.remove('flash'), 800);
      }

      notesGrid.appendChild(card);
    });
  }

  function loadForEdit(id){
    const note = notes.find(n=>n.id===id);
    if(!note) return;
    titleInput.value = note.title;
    contentInput.value = note.content;
    editingId = id;
    setFormMode(true);
    titleInput.focus();
  }

  // events
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    if(!validate()) return;
    const t = titleInput.value.trim();
    const c = contentInput.value.trim();
    const now = new Date().toISOString();
    if(editingId){
      const idx = notes.findIndex(n=>n.id===editingId);
      if(idx !== -1){
        notes[idx].title = t;
        notes[idx].content = c;
        notes[idx].updatedAt = now;
        lastSavedId = notes[idx].id;
      }
    } else {
      const id = String(Date.now()) + String(Math.floor(Math.random()*1000));
      const obj = { id, title:t, content:c, updatedAt:now };
      notes.unshift(obj);
      lastSavedId = id;
    }
    saveNotes();
    resetForm();
    render();
    // clear saved marker after a short while
    setTimeout(()=>{ lastSavedId = null; render(); },900);
  });

  cancelBtn.addEventListener('click', ()=>{ resetForm(); });

  titleInput.addEventListener('input', ()=>{ if(titleInput.value.trim()) titleError.textContent=''; });
  contentInput.addEventListener('input', ()=>{ if(contentInput.value.trim()) contentError.textContent=''; });

  searchInput.addEventListener('input', ()=>{ render(); });

  // init
  notes = loadNotes();
  render();

  // expose for debugging (optional)
  window.__notes_app = { getNotes: ()=>notes };

})();
