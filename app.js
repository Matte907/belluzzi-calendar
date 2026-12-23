'use strict';
const $ = s => document.querySelector(s);
const CATS = {circolare:['Circolare','#2563eb'],riunione:['Riunione','#7c3aed'],scadenza:['Scadenza','#dc2626'],studenti:['Studenti','#059669'],altro:['Altro','#6b7280']};
const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const KEY = 'bdv-calendar-v1';
const pad = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

let events = []; try { events = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { events = []; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(events)); } catch { toast('Salvataggio non riuscito'); } };
let view = new Date(); view.setDate(1);
let sel = iso(new Date()), q = '', filt = new Set(Object.keys(CATS)), cands = [];

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2200);}
const visible = e => filt.has(e.cat) && (!q || `${e.title} ${e.notes} ${e.circ}`.toLowerCase().includes(q));
const byDate = (a,b) => (a.date + (a.time||'')).localeCompare(b.date + (b.time||''));

/* ---------- rendering ---------- */
function render(){
  $('#month').textContent = `${MESI[view.getMonth()]} ${view.getFullYear()}`;
  const g = $('#grid'); g.innerHTML = '';
  ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].forEach(d => g.insertAdjacentHTML('beforeend', `<div class="dow">${d}</div>`));
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay()+6)%7));
  const today = iso(new Date());
  for (let i=0;i<42;i++){
    const d = new Date(start); d.setDate(start.getDate()+i); const k = iso(d);
    const evs = events.filter(e => e.date===k && visible(e));
    const b = document.createElement('button'); b.type='button';
    b.className = 'day' + (d.getMonth()!==view.getMonth()?' out':'') + (k===today?' today':'') + (k===sel?' sel':'');
    b.setAttribute('aria-label', `${d.getDate()} ${MESI[d.getMonth()]}, ${evs.length} impegni`);
    b.innerHTML = `<span class="n">${d.getDate()}</span><span class="dots">${evs.slice(0,6).map(e=>`<i class="dot" style="background:${CATS[e.cat]?.[1]||'#888'}"></i>`).join('')}</span>${evs.length>6?`<span class="more">+${evs.length-6}</span>`:''}`;
    b.onclick = () => { sel = k; render(); };
    g.appendChild(b);
  }
  $('#filters').innerHTML = Object.entries(CATS).map(([k,[n,c]]) =>
    `<button class="chip" data-k="${k}" aria-pressed="${filt.has(k)}" style="background:${c}22;border-color:${c}"><i class="dot" style="background:${c}"></i>${n}</button>`).join('');
  document.querySelectorAll('.chip').forEach(c => c.onclick = () => { filt.has(c.dataset.k)?filt.delete(c.dataset.k):filt.add(c.dataset.k); render(); });
  const [y,m,dd] = sel.split('-').map(Number);
  $('#dayTitle').textContent = `${dd} ${MESI[m-1]} ${y}`;
  list('#dayList', events.filter(e=>e.date===sel && visible(e)).sort(byDate), 'Nessun impegno in questo giorno.');
  const t = iso(new Date());
  list('#upList', events.filter(e=>e.date>=t && visible(e)).sort(byDate).slice(0,8), 'Nessun impegno in arrivo.');
}
function list(sel_, arr, empty){
  const box = $(sel_);
  box.innerHTML = arr.length ? arr.map(e => {
    const [y,m,d] = e.date.split('-');
    return `<article class="ev" style="--c:${CATS[e.cat]?.[1]||'#888'}"><b>${esc(e.title)}</b>
    <small>${+d} ${MESI[m-1]} ${y}${e.time?' · ore '+esc(e.time):''} · ${CATS[e.cat]?.[0]||'Altro'}${e.circ?' · circ. n. '+esc(e.circ):''}</small>
    ${e.notes?`<p>${esc(e.notes)}</p>`:''}${e.source?`<small>Fonte: ${esc(e.source)}</small>`:''}
    <div class="ea"><button data-edit="${e.id}">Modifica</button><button data-del="${e.id}">Elimina</button></div></article>`;
  }).join('') : `<p class="empty">${empty}</p>`;
  box.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openEvent(events.find(e=>e.id===b.dataset.edit)));
  box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if(confirm('Eliminare questo impegno?')){ events = events.filter(e=>e.id!==b.dataset.del); persist(); render(); toast('Eliminato'); }});
}

/* ---------- form impegno ---------- */
const f = $('#fEvent');
f.cat.innerHTML = Object.entries(CATS).map(([k,[n]])=>`<option value="${k}">${n}</option>`).join('');
function openEvent(e){
  f.reset(); f.dataset.id = e?.id || '';
  $('#evHead').textContent = e?.id ? 'Modifica impegno' : 'Nuovo impegno';
  const v = e || {date: sel, cat:'altro'};
  for (const k of ['title','date','time','cat','circ','notes','source']) f[k].value = v[k] || '';
  $('#dEvent').showModal();
}
f.onsubmit = ev => {
  ev.preventDefault();
  const o = {title:f.title.value.trim(), date:f.date.value, time:f.time.value, cat:f.cat.value, circ:f.circ.value.trim(), notes:f.notes.value.trim(), source:f.source.value.trim()};
  if (!o.title || !o.date) return;
  if (f.dataset.id) events = events.map(e => e.id===f.dataset.id ? {...e,...o} : e); else events.push({id:uid(),...o});
  persist(); sel = o.date; view = new Date(+o.date.slice(0,4), +o.date.slice(5,7)-1, 1);
  $('#dEvent').close(); render(); toast('Salvato');
};
$('#evCancel').onclick = () => $('#dEvent').close();
$('#bNew').onclick = () => openEvent(null);

/* ---------- parsing a regole (NO AI) ---------- */
const MRE = MESI.join('|');
function guessCat(t){
  t = t.toLowerCase();
  if (/scrutin|consiglio|collegio|riunione|dipartimento|convocazione/.test(t)) return 'riunione';
  if (/scadenza|entro il|entro e non oltre|termine/.test(t)) return 'scadenza';
  if (/student|alunn|class[ei]|assemblea|uscita|gita|open day|orientamento/.test(t)) return 'studenti';
  return 'circolare';
}
function parseText(raw, source){
  const text = raw.replace(/\r/g,'').replace(/[ \t]+/g,' ');
  const flat = text.replace(/\s+/g,' ');
  const circ = (flat.match(/circolare\s*(?:n\.?|num\.?|numero)?\s*°?\s*(\d{1,4})/i)||[])[1] || '';
  let title = (text.match(/oggetto\s*:?\s*([^\n]{8,140})/i)||[])[1];
  if (!title) title = text.split('\n').map(s=>s.trim()).find(s=>s.length>12) || 'Impegno da circolare';
  title = title.replace(/^[«"“]|[»"”]$/g,'').trim().slice(0,120);
  const yearCtx = (flat.match(/\b(20\d{2})\b/)||[])[1] || String(new Date().getFullYear());
  const found = [];
  const push = (d,m,y,idx,len) => {
    d=+d; m=+m; y=y?+y:+yearCtx; if (y<100) y+=2000;
    if (m<1||m>12||d<1||d>31||y<2000||y>2100) return;
    const k = `${y}-${pad(m)}-${pad(d)}`;
    if (found.some(x=>x.date===k)) return;
    const ctx = flat.slice(Math.max(0,idx-60), idx+len+110).trim();
    const tm = flat.slice(idx, idx+len+90).match(/(?:ore|alle|h\.?)\s*(\d{1,2})\s*[:.,]\s*(\d{2})|(?:ore|alle)\s*(\d{1,2})\b/i);
    const time = tm ? (tm[1] ? `${pad(+tm[1])}:${tm[2]}` : `${pad(+tm[3])}:00`) : '';
    found.push({date:k, time, ctx, idx});
  };
  let r;
  const numRe = /\b(\d{1,2})\s*[\/\.\-]\s*(\d{1,2})(?:\s*[\/\.\-]\s*(\d{2,4}))?\b/g;
  while ((r = numRe.exec(flat))) { if (/\d[:]\d/.test(r[0])) continue; push(r[1], r[2], r[3], r.index, r[0].length); }
  const txtRe = new RegExp(`\\b(\\d{1,2})\\s*(?:°|º)?\\s*(${MRE})\\s*(20\\d{2})?`, 'gi');
  while ((r = txtRe.exec(flat))) push(r[1], MESI.indexOf(r[2].toLowerCase())+1, r[3], r.index, r[0].length);
  return found.sort((a,b)=>a.idx-b.idx).map(c => ({
    on:true, title, date:c.date, time:c.time, cat:guessCat(c.ctx+' '+title), circ, notes:'…'+c.ctx+'…', source }));
}

/* ---------- import file ---------- */
const loadScript = url => new Promise((ok,ko)=>{const s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=()=>ko(new Error('Libreria non raggiungibile (serve connessione la prima volta)'));document.head.appendChild(s);});
async function readFile(file){
  const n = file.name.toLowerCase();
  if (n.endsWith('.pdf')){
    if (!window.pdfjsLib) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({data: await file.arrayBuffer()}).promise; let out='';
    for (let i=1;i<=pdf.numPages;i++){ const c = await (await pdf.getPage(i)).getTextContent(); out += c.items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('')+'\n'; }
    return out;
  }
  if (n.endsWith('.docx')){
    if (!window.mammoth) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
    return (await mammoth.extractRawText({arrayBuffer: await file.arrayBuffer()})).value;
  }
  if (n.endsWith('.txt')) return file.text();
  return null; // immagini: nessun OCR
}
const msg = t => $('#impMsg').textContent = t;
function showCands(){
  const box = $('#impRes');
  box.innerHTML = cands.map((c,i)=>`<div class="cand"><label><input type="checkbox" data-i="${i}" data-f="on" ${c.on?'checked':''} style="width:auto"> Aggiungi</label>
   <label>Titolo<input data-i="${i}" data-f="title" value="${esc(c.title)}"></label>
   <div class="row"><label>Data<input type="date" data-i="${i}" data-f="date" value="${c.date}"></label><label>Ora<input type="time" data-i="${i}" data-f="time" value="${c.time}"></label></div>
   <label>Tipo<select data-i="${i}" data-f="cat">${Object.entries(CATS).map(([k,[n]])=>`<option value="${k}" ${k===c.cat?'selected':''}>${n}</option>`).join('')}</select></label>
   <div class="ctx">${esc(c.notes)}</div></div>`).join('');
  box.querySelectorAll('[data-i]').forEach(el => el.onchange = () => { const c = cands[el.dataset.i]; c[el.dataset.f] = el.type==='checkbox' ? el.checked : el.value; });
  $('#impSaveBar').hidden = !cands.length;
}
function analyse(text, source){
  cands = parseText(text, source); showCands();
  msg(cands.length ? `Trovate ${cands.length} date. Verifica e correggi prima di salvare.` : 'Nessuna data riconosciuta: usa "Nuovo impegno" per inserirla a mano.');
}
$('#bImport').onclick = () => { $('#impRes').innerHTML=''; $('#impSaveBar').hidden=true; msg(''); $('#dImport').showModal(); };
$('#impClose').onclick = () => $('#dImport').close();
$('#impGo').onclick = () => { const t = $('#paste').value.trim(); t ? analyse(t, 'testo incollato') : msg('Incolla del testo o scegli un file.'); };
$('#file').onchange = async e => {
  const file = e.target.files[0]; if (!file) return; msg('Lettura in corso…');
  try {
    const t = await readFile(file);
    if (t === null){ $('#dImport').close(); openEvent({date:sel, cat:'circolare', source:file.name}); toast('Immagine: inserisci i dati a mano'); }
    else analyse(t, file.name);
  } catch(err){ msg('Errore: ' + err.message); }
  e.target.value = '';
};
$('#impSave').onclick = () => {
  const ok = cands.filter(c=>c.on && c.date && c.title);
  ok.forEach(c => events.push({id:uid(), title:c.title, date:c.date, time:c.time, cat:c.cat, circ:c.circ, notes:c.notes, source:c.source}));
  persist(); if (ok[0]) { sel = ok[0].date; view = new Date(+sel.slice(0,4), +sel.slice(5,7)-1, 1); }
  $('#dImport').close(); render(); toast(`${ok.length} impegni aggiunti`);
};

/* ---------- export / backup ---------- */
function download(name, type, data){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
const icsEsc = s => String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
$('#bIcs').onclick = () => {
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Belluzzi da Vinci//Calendario Docenti//IT','CALSCALE:GREGORIAN'];
  events.forEach(e => {
    const d = e.date.replace(/-/g,''); L.push('BEGIN:VEVENT',`UID:${e.id}@belluzzi-calendar`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`);
    if (e.time) L.push(`DTSTART:${d}T${e.time.replace(':','')}00`); else { const n=new Date(e.date+'T12:00:00'); n.setDate(n.getDate()+1); L.push(`DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${iso(n).replace(/-/g,'')}`); }
    L.push(`SUMMARY:${icsEsc((e.circ?`[Circ. ${e.circ}] `:'')+e.title)}`,`DESCRIPTION:${icsEsc(e.notes)}`,`CATEGORIES:${icsEsc(CATS[e.cat]?.[0])}`,'END:VEVENT');
  });
  L.push('END:VCALENDAR'); download('calendario-docenti.ics','text/calendar',L.join('\r\n')); toast('File .ics creato: importalo in Google Calendar');
};
$('#bBackup').onclick = () => download('calendario-backup.json','application/json',JSON.stringify(events,null,1));
$('#bRestore').onclick = () => $('#fRestore').click();
$('#fRestore').onchange = async e => {
  try { const a = JSON.parse(await e.target.files[0].text()); if(!Array.isArray(a)) throw 0;
    const ids = new Set(events.map(x=>x.id)); a.filter(x=>x&&x.date&&x.title).forEach(x=>{ if(!ids.has(x.id)) events.push({...x, id:x.id||uid()}); });
    persist(); render(); toast('Backup ripristinato'); } catch { toast('File di backup non valido'); }
  e.target.value = '';
};

/* ---------- navigazione + PWA ---------- */
$('#prev').onclick = () => { view.setMonth(view.getMonth()-1); render(); };
$('#next').onclick = () => { view.setMonth(view.getMonth()+1); render(); };
$('#today').onclick = () => { view = new Date(); view.setDate(1); sel = iso(new Date()); render(); };
$('#q').oninput = e => { q = e.target.value.toLowerCase().trim(); render(); };
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
render();
