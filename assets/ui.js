const menu=document.querySelector('.menu'),nav=document.querySelector('nav')
function toggle(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
const $=id=>document.getElementById(id)
const copyText=(fr,en)=>document.documentElement.lang==='fr'?fr:en
function bindCopy(button,getBib){
 button.hidden=false
 const feedback=document.createElement('span')
 feedback.setAttribute('role','status')
 feedback.className='bib-feedback'
 button.after(feedback)
 let timer
 button.onclick=async()=>{
  feedback.classList.remove('bib-sr')
  const value=getBib()
  if(!value)return
  const label=button.dataset.original||button.textContent
  let ok=false
  try{await navigator.clipboard.writeText(value);ok=true}
  catch{
   const area=document.createElement('textarea')
   area.value=value
   area.readOnly=true
   area.className='bib-manual'
   area.setAttribute('aria-label','BibTeX')
   feedback.replaceChildren(area)
   area.focus({preventScroll:true})
   area.select()
   try{ok=document.execCommand('copy')}catch{}
   if(!ok){
    clearTimeout(timer)
    feedback.prepend(copyText('Copie automatique impossible. Copiez le texte sélectionné.','Automatic copy failed. Copy the selected text.'))
    return
   }
   button.focus({preventScroll:true})
  }
  clearTimeout(timer)
  const done=copyText('Copié ✓','Copied ✓')
  feedback.textContent=done
  feedback.classList.add('bib-sr')
  button.dataset.original=label
  button.textContent=done
  timer=setTimeout(()=>{
   if(button.textContent===done)button.textContent=button.dataset.original
   delete button.dataset.original
   feedback.textContent=''
   feedback.classList.remove('bib-sr')
  },2200)
 }
}
document.querySelectorAll('.copy-bib').forEach(button=>{
 const code=button.parentElement.querySelector('pre')
 bindCopy(button,()=>code.textContent)
})
if($('records')){
const t=(a,b)=>document.documentElement.lang==='fr'?a:b, records=JSON.parse($('records').textContent),data=new Map(records.map(p=>[p.id,p])),selected=new Set(),form=document.querySelector('form'),rows=[...$('rows').children],modal=$('modal')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('-',' ')
const text=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;$('inside').append(el);return el}
const action=(label,fn)=>{const el=text('button',label);el.className='button';el.onclick=fn}
const openPanel=title=>{$('inside').replaceChildren();text('h2',title);modal.showModal()}
$('close').onclick=()=>modal.close()
if(new URLSearchParams(location.search).has('standalone'))document.body.classList.add('standalone')
let page=0,only=false,visible=[]
function refresh(){
 const f=Object.fromEntries(new FormData(form))
 visible=[]
 const order=rows.slice()
 if(f.sort)order.sort((a,b)=>{const x=data.get(a.dataset.id).year,y=data.get(b.dataset.id).year;return !x?1:!y?-1:(f.sort==='asc'?1:-1)*(x-y)})
 for(const el of order){
 const d=el.dataset,p=data.get(d.id),has=kind=>p.resources.some(r=>r.kind===kind)
 const attrs={...d,venue:p.venue,project:p.projects.join('|')||t('Non renseigné','Unspecified'),access:p.resources.some(x=>x.access==='open')?t('Libre accès','Open access'):t('Non renseigné','Unspecified'),prisme:has('object')?t('Disponible','Available'):t('Indisponible','Unavailable')}
 const match=Object.entries(f).every(([k,v])=>!v||k==='sort'||(k==='q'?norm([p.title,p.doi,p.venue,d.status,...p.authors,...p.keywords,d.topic].join(' ')).includes(norm(v.trim())):k==='from'?p.year>=+v:k==='to'?p.year&&p.year<=+v:attrs[k].split('|').includes(v)))
 el.hidden=only?!selected.has(p.id):!match
 if(!el.hidden)visible.push(p)
 el.querySelector('input').checked=selected.has(p.id)
 if(el!==$('rows').children[order.indexOf(el)])$('rows').append(el)
 }
 if(order.some((el,i)=>$('rows').children[i]!==el))$('rows').append(...order)
 const count=Math.ceil(visible.length/10)
 page=Math.max(0,Math.min(page,count-1))
 for(const el of order){const index=visible.indexOf(data.get(el.dataset.id));el.hidden=index<page*10||index>=page*10+10}
 $('pager').hidden=count<2;$('back').disabled=!page;$('next').disabled=page+1>=count
 $('page').textContent=(page+1)+' / '+count
 $('n').textContent=visible.length
 $('tray').hidden=!selected.size
 $('total').textContent=t('Sélection · ','Selected · ')+selected.size
 $('only').textContent=only?t('Retour aux résultats','Back to results'):t('Voir la sélection','View selection')
 $('all').disabled=only||!visible.length
 $('notice').textContent=only?t('Sélection temporaire · Filtres suspendus','Temporary selection · Filters paused'):!visible.length?t('Aucun résultat. Modifiez les filtres.','No results. Adjust the filters.'):''
 for(const [id,label] of [['explore',t('Explorer avec mon IA','Explore with my AI')],['export','BibTeX ↓'],['copy-all',t('Copier le BibTeX','Copy BibTeX')]]){
 delete $(id).dataset.original
 $(id).textContent=label+' ('+(selected.size||visible.length)+')';$(id).disabled=!selected.size&&!visible.length
 }
}
const target=()=>selected.size?[...selected].map(id=>data.get(id)):visible
function change(){if(!selected.size)only=false;refresh()}
for(const el of rows){
 const p=data.get(el.dataset.id)
 el.querySelector('input').onchange=e=>{if(e.target.checked)selected.add(p.id);else selected.delete(p.id);change()}
 el.querySelector('.cite').onclick=()=>{openPanel(t('Citation bibliographique','Bibliographic citation'));text('p',p.cite);const copy=text('button',t('Copier le BibTeX','Copy BibTeX'));copy.className='copy-bib';bindCopy(copy,()=>p.bib);text('pre',p.bib);action('BibTeX ↓',()=>download(p.id+'.bib',p.bib))}
}
function turn(step){page+=step;refresh();const bar=document.querySelector('.count');bar.focus();bar.scrollIntoView()}
$('back').onclick=()=>turn(-1);$('next').onclick=()=>turn(1)
form.oninput=()=>{only=false;page=0;refresh()};form.onreset=()=>setTimeout(()=>{only=false;page=0;refresh()});form.onsubmit=e=>e.preventDefault()
$('all').onclick=()=>{visible.forEach(p=>selected.add(p.id));change()}
$('only').onclick=()=>{only=!only;page=0;refresh()}
$('clear').onclick=()=>{selected.clear();change()}
function download(name,value){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const selectedBib=()=>target().map(p=>p.bib).join('\n\n')
bindCopy($('copy-all'),selectedBib)
$('export').onclick=()=>download('motce.bib',selectedBib())
$('share').onclick=()=>{
 openPanel(t('Partager une sélection temporaire','Share a temporary selection'))
 const local=location.protocol==='file:',u=new URL('publications/index.html',document.baseURI)
 u.hash='ids='+[...selected].join(',')
 text('p',local?t('Lien relatif à cette maquette et à sa langue. Utilisez-le dans le dossier extrait. Aucun site n’est publié.','Relative to this design and language in the extracted folder. No site has been published.'):t('Seuls les identifiants publics sont inclus.','Only public identifiers are included.'))
 const field=text('textarea','');field.readOnly=true;field.setAttribute('aria-label','URL');field.value=local?'publications/index.html'+u.hash:u.href;field.onfocus=()=>field.select()
 const a=text('a',t('Ouvrir la sélection →','Open selection →'));a.href=u.href;a.target='_blank';a.rel='noopener'
}
function restore(){
 if(location.hash.startsWith('#ids=')){
 selected.clear();for(const id of location.hash.slice(5).split(','))if(data.has(id))selected.add(id)
 only=selected.size>0
 }
 refresh()
}
window.onhashchange=restore;restore()
$('explore').onclick=()=>{
 const items=target()
 openPanel(t('Explorer avec mon assistant IA','Explore with my AI assistant'))
 text('small',items.length+' publications · '+t('Références uniquement','References only'))
 text('p',t('Aucun objet PRISME disponible. Les notices ne suffisent pas pour comparer les résultats. Aucun fichier ou message ne sera transmis à une IA.','No PRISME object available. References alone cannot support a comparison of results. No files or messages are sent to AI.'))
 const sel=text('select','');sel.setAttribute('aria-label',t('Objectif','Goal'))
 t(['Synthèse','Comparer les méthodes','Évolution du thème','Limites communes','Résultats expérimentaux','Présentation pédagogique','Revue ciblée','Questions ouvertes'],['Synthesis','Compare methods','Topic evolution','Common limitations','Experimental results','Teaching outline','Focused review','Open questions']).forEach(s=>sel.add(new Option(s,s)))
 const box=text('textarea','');box.setAttribute('aria-label',t('Consigne locale','Local prompt'))
 sel.onchange=()=>box.value=sel.value+t(' — Distingue les faits documentés des hypothèses. Cite les DOI et précise quels textes manquent. Ne déduis aucun résultat d’un titre.',' — Separate documented facts from hypotheses. Cite DOIs and identify missing texts. Never infer results from titles.')
 sel.onchange()
 const context=()=>({format:'motce-references-v1',scope:'metadata-only',prompt:box.value,records:items.map(({id,title,authors,year,venue,doi,cite})=>({id,title,authors,year,venue,doi,cite}))})
 text('p',t('Téléchargez les références puis ouvrez-les dans votre assistant personnel.','Download the references and open them in your own assistant.'))
 action('Markdown ↓',()=>download('motce.md','# MOTCE · '+t('Références uniquement','References only')+'\n\n'+box.value+'\n\n'+items.map(p=>'- ['+p.id+'] '+p.cite).join('\n')))
 action('JSON ↓',()=>download('motce.json',JSON.stringify(context(),null,2)))
}
}
document.onkeydown=e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}}

const brandCube = document.querySelector('.cube-brand img')
if (brandCube && document.documentElement.dataset.cube) {
  brandCube.src = document.documentElement.dataset.cube
}

const featured = document.querySelector('#featured')
if (featured) {
  const choices = featured.content.children
  if (choices.length) {
    const pick = Math.floor(Math.random() * choices.length)
    document.querySelector('.focus .feature').replaceWith(choices[pick].cloneNode(true))
  }
}
if(document.querySelector('.catalogue #explore')){
 const controls=$('explore'),catalogue=controls.parentElement
 // Mélange de Fisher-Yates une fois par chargement, avant tout filtrage.
 const shelf=catalogue.querySelector(':scope > .shelf')
 const projects=[...shelf.children]
 for(let i=projects.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   const item=projects[i]
   projects[i]=projects[j]
   projects[j]=item
 }
 shelf.append(...projects)
 if(projects.length>1 && $('order-note')) $('order-note').hidden=false
 const entries=[...catalogue.querySelectorAll('.entry')]
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const search=controls.querySelector('input'),axis=controls.querySelector('select')
 const filter=()=>{
   const words=normalize(search.value).trim().split(/\s+/)
   for(const item of entries){
     const text=normalize(item.textContent+' '+item.dataset.search)
     item.hidden=(!!axis.value && item.dataset.axis!==axis.value)||words.some(w=>!text.includes(w))
   }
   catalogue.querySelector('[role=status]').hidden=entries.some(item=>!item.hidden)
 }
 controls.hidden=false
 search.oninput=axis.onchange=filter
 window.addEventListener('pageshow',filter)
 const old=location.hash.slice(1)
 for(const item of entries){
   if(old===item.dataset.legacy)location.replace(item.querySelector('a').href)
   if(old==='theses-'+item.dataset.legacy && item.querySelector('[href$="-theses.html"]'))location.replace(item.querySelector('[href$="-theses.html"]').href)
 }
}
