/* Catalogo Pro - offline-first PWA. Dati locali in IndexedDB; cloud attivabile con Supabase. */
const DB_NAME='catalogoProDB',DB_VERSION=1,STORE='state';
const defaults={schemaVersion:9,products:[],prices:[],amazonItems:[],marketProducts:[],marketPrices:[],purchases:[],sales:[],movements:[],stores:['MD','Acqua & Sapone','Eurospin','Lidl','Conad','Coop','Carrefour','Altro'],categories:['Alimentari','Bevande','Igiene personale','Bellezza','Casa e pulizia','Carta e monouso','Animali','Altro'],settings:{budget:null,budgetMode:'flex',revenueMode:'profit',capital:0,profit:0,expenses:0,currency:'EUR'},updatedAt:new Date().toISOString()};
let state=structuredClone(defaults),page='home',searchTerm='',modalAction=null,modalSaving=false,storageReady=false;
const quantityNum=v=>{const n=Number(v);return Number.isFinite(n)?Math.round(n*1000000)/1000000:0};
const $=s=>document.querySelector(s), money=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(Math.round(((Number(n)||0)+Number.EPSILON)*100)/100), num=v=>Math.round((Number(v)||0)*100)/100, uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
function openDB(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=()=>{
   const db=request.result;
   if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE);
  };
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||Error('Apertura archivio non riuscita'));
  request.onblocked=()=>reject(Error('Archivio bloccato da un’altra scheda aperta'));
 });
}
async function persist(){
 if(!storageReady)throw Error('Salvataggio sospeso: archivio locale non inizializzato. Ricarica l’app e riprova.');
 state.updatedAt=new Date().toISOString();
 let db;
 try{
  db=await openDB();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).put(state,'main');
   tx.oncomplete=resolve;
   tx.onerror=()=>reject(tx.error||Error('Errore di salvataggio'));
   tx.onabort=()=>reject(tx.error||Error('Salvataggio annullato'));
  });
 }catch(error){
  toast(error?.name==='QuotaExceededError'?'Spazio di archiviazione esaurito: esporta un backup o riduci le foto.':'Errore durante il salvataggio: '+(error.message||'riprova'));
  throw error;
 }finally{db?.close()}
}
function normalizeState(raw){
 const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const next={...structuredClone(defaults),...source};
 const arrays=['products','prices','amazonItems','marketProducts','marketPrices','purchases','sales','movements','stores','categories'];
 for(const key of arrays)if(!Array.isArray(next[key]))next[key]=structuredClone(defaults[key]);
 if(!next.schemaVersion){
  next.amazonItems=next.amazonItems.map(item=>{
   const copy={...item};
   if((copy.subscribePrice==null||copy.subscribePrice==='')&&copy.offerPrice!=null&&copy.offerPrice!==''){
    copy.subscribePrice=copy.offerPrice;copy.offerPrice='';
   }
   return copy;
  });
 }
 next.amazonItems=next.amazonItems.map(item=>({...item,offerPrice:item.offerPrice??''}));
 next.stores=normalizedStores(next.stores);
 next.settings={...defaults.settings,...(next.settings&&typeof next.settings==='object'&&!Array.isArray(next.settings)?next.settings:{})};
 next.marketPrices=next.marketPrices.map(item=>({...item,store:String(item.store||'').trim()}));
 next.marketProducts=next.marketProducts.map(item=>({...item,
  linkedProductId:next.products.some(product=>product.id===item.linkedProductId)
   ?item.linkedProductId
   :(next.products.find(product=>item.ean&&String(product.ean||'').trim()===String(item.ean).trim())?.id||'')
 }));
 next.amazonItems=next.amazonItems.map(item=>{
  const linkedMarket=next.marketProducts.find(product=>product.id===item.linkedMarketProductId)
   ||next.marketProducts.find(product=>item.ean&&product.ean&&String(product.ean).trim()===String(item.ean).trim());
  const linkedProductId=next.products.some(product=>product.id===item.linkedProductId)?item.linkedProductId:(linkedMarket?.linkedProductId||'');
  return {...item,linkedProductId,linkedMarketProductId:linkedMarket?.id||''};
 });
 next.settings.profit=num(next.sales.reduce((sum,item)=>sum+num(item.profit),0));
 next.settings.expenses=num(next.sales.reduce((sum,item)=>sum+num(item.extraCost),0));
 next.schemaVersion=9;
 return next;
}
async function load(){
 let db;
 try{
  db=await openDB();
  const raw=await new Promise((resolve,reject)=>{
   const request=db.transaction(STORE).objectStore(STORE).get('main');
   request.onsuccess=()=>resolve(request.result||null);
   request.onerror=()=>reject(request.error||Error('Lettura archivio non riuscita'));
  });
  const hadData=!!raw;
  state=normalizeState(raw||defaults);
  storageReady=true;
  if(!hadData||raw?.schemaVersion!==state.schemaVersion||!Array.isArray(raw?.stores)||raw?.settings?.profit!==state.settings.profit||raw?.settings?.expenses!==state.settings.expenses){
   await persist();
  }
 }catch(error){
  storageReady=false;
  console.error('Catalogo Pro: caricamento archivio non riuscito',error);
  toast('Archivio locale non disponibile: '+(error.message||'errore di lettura')+'. I salvataggi sono sospesi per proteggere i dati.');
 }finally{db?.close()}
}
function normalizedStores(list){const result=[];for(const value of [...(Array.isArray(list)?list:[]),'Acqua & Sapone']){const v=String(value||'').trim();if(v&&!result.some(x=>x.toLocaleLowerCase('it')===v.toLocaleLowerCase('it')))result.push(v)}return result}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300)}
function product(id){return state.products.find(x=>x.id===id)}
function normalizeIdentity(value=''){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
function productIdentity(p){return {name:normalizeIdentity(p?.name),brand:normalizeIdentity(p?.brand),variant:normalizeIdentity(p?.fragrance||p?.variant),format:normalizeIdentity(p?.format),category:normalizeIdentity(p?.category)}}
function productMatchScore(candidate,source){
 const a=productIdentity(candidate),b=productIdentity(source);if(!a.name||!b.name)return 0;
 const tokens=x=>new Set(x.split(' ').filter(t=>t.length>1));const aa=tokens(a.name),bb=tokens(b.name);const overlap=[...aa].filter(t=>bb.has(t)).length/Math.max(1,new Set([...aa,...bb]).size);
 let score=overlap*.62;if(a.name===b.name)score+=.22;
 if(a.brand&&b.brand)score+=a.brand===b.brand?.12:-.24;
 if(a.variant&&b.variant)score+=a.variant===b.variant?.12:-.32;else if(a.variant!==b.variant)score-=.08;
 if(a.category&&b.category)score+=a.category===b.category?.04:0;
 if(a.format&&b.format)score+=a.format===b.format?.08:-.06;
 return Math.max(0,Math.min(1,score));
}
function productSuggestions(source,excludeId=''){
 const list=state.products.filter(p=>p.id!==excludeId).map(p=>({product:p,score:productMatchScore(p,source)}));
 if(!normalizeIdentity(source?.name))return list.sort((a,b)=>String(a.product.name||'').localeCompare(String(b.product.name||''),'it')).slice(0,100);
 return list.sort((a,b)=>b.score-a.score).slice(0,8);
}
function productSuggestionHint(source,excludeId=''){
 if(!normalizeIdentity(source?.name))return 'L’EAN è facoltativo. Inserisci nome, marca, variante e formato; potrai poi selezionare la scheda principale corrispondente.';
 const suggestions=productSuggestions(source,excludeId);if(!suggestions.length)return 'Nessun prodotto nel catalogo principale: puoi crearne uno o lasciare il prodotto non collegato.';
 const best=suggestions[0];return `Possibile corrispondenza: ${esc(best.product.name)} (${Math.round(best.score*100)}%). Verifica marca, variante e formato prima di confermare.`;
}
function bindProductLinkSuggestions(selectName,sourceFields,currentId='',specialValue='',specialLabel=''){
 const form=$('#modalForm'),select=form?.elements?.[selectName];if(!select)return;
 const refresh=()=>{
  const selected=select.value||currentId,source={};for(const key of sourceFields)source[key]=form.elements[key]?.value||'';
  const suggestions=productSuggestions(source);if(selected&&!suggestions.some(x=>x.product.id===selected)){const existing=product(selected);if(existing)suggestions.push({product:existing,score:productMatchScore(existing,source)})}
  select.innerHTML='<option value="">Non collegato</option>'+suggestions.map(({product:p,score})=>`<option value="${p.id}">${esc(p.name)} · corrispondenza ${Math.round(score*100)}%</option>`).join('')+(specialValue?`<option value="${specialValue}">${esc(specialLabel)}</option>`:'');
  if(selected&&(selected===specialValue||suggestions.some(x=>x.product.id===selected)))select.value=selected;
 };
 for(const key of sourceFields){const input=form.elements[key];input?.addEventListener('input',refresh);input?.addEventListener('change',refresh)}
 refresh();
}
function available(id){return state.movements.filter(m=>m.productId===id).reduce((s,m)=>s+m.qty,0)}function costOf(p){const lots=state.purchases.filter(x=>x.productId===p.id);const q=lots.reduce((s,x)=>s+x.qty,0);return q?lots.reduce((s,x)=>s+x.qty*x.unitCost,0)/q:(p.baseCost||0)}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function title(text,sub='',action=''){return `<div class="page-title"><div><h2>${text}</h2>${sub?`<p class="sub">${sub}</p>`:''}</div>${action}</div>`}
function empty(text){return `<div class="card empty">${text}</div>`}
function nav(){document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page))}
function render(){nav();const v=$('#view');if(page==='home')v.innerHTML=home();else if(page==='products')v.innerHTML=productsPage();else if(page==='prices')v.innerHTML=pricesPage();else if(page==='stock')v.innerHTML=stockPage();else if(page==='amazon')v.innerHTML=amazonPage();else if(page==='supermarkets')v.innerHTML=supermarketsPage();else if(page==='compare')v.innerHTML=comparePage();else if(page==='more')v.innerHTML=morePage();else v.innerHTML=modulePage(page);bindView()}
function home(){const spent=state.purchases.reduce((s,x)=>s+x.qty*x.unitCost,0),revenue=state.sales.reduce((s,x)=>s+x.qty*x.unitPrice,0),profit=state.sales.reduce((s,x)=>s+x.profit,0),stockValue=state.products.reduce((s,p)=>s+Math.max(0,available(p.id))*costOf(p),0),budget=state.settings.budget;return `${title('Panoramica','La situazione aggiornata del tuo catalogo',`<button class="btn primary small" data-action="add-product">＋ Prodotto</button>`)}<div class="stats"><div class="stat"><label>Acquisti registrati</label><strong>${money(spent)}</strong></div><div class="stat"><label>Utile realizzato</label><strong class="green">${money(state.settings.profit)}</strong></div><div class="stat"><label>Valore magazzino</label><strong>${money(stockValue)}</strong></div><div class="stat"><label>Vendite totali</label><strong>${money(revenue)}</strong></div></div><div class="section-label">CONTROLLO BUDGET</div><div class="card"><div class="row"><div><small class="muted">Budget di riferimento</small><h3 style="margin:5px 0">${budget==null?'Non impostato':money(budget)}</h3></div><button class="btn secondary small" data-action="settings">Imposta</button></div>${budget==null?'<p class="sub">Imposta un budget per monitorare gli acquisti. La modalità flessibile mostrerà un avviso, senza bloccare le registrazioni.</p>':`<div class="bar"><span style="width:${Math.min(100,(spent/budget)*100)}%"></span></div><p class="sub">Acquisti registrati: ${money(spent)} · ${spent>budget?'Hai superato il budget di '+money(spent-budget):'Disponibili: '+money(budget-spent)}</p>`}</div><div class="section-label">AZIONI RAPIDE</div><div class="quick-grid"><button class="quick" data-action="add-product"><span class="glyph">▦</span><b>Nuovo prodotto</b><small>Aggiungi al catalogo</small></button><button class="quick" data-action="add-price"><span class="glyph">⇄</span><b>Registra un prezzo</b><small>Confronta supermercati</small></button><button class="quick" data-action="add-purchase"><span class="glyph">＋</span><b>Registra acquisto</b><small>Carica il magazzino</small></button><button class="quick" data-action="add-sale"><span class="glyph">↗</span><b>Registra vendita</b><small>Calcola il margine</small></button></div><div class="section-label">ULTIMI MOVIMENTI</div>${recentMovements()}`}
function recentMovements(){const arr=[...state.purchases.map(x=>({...x,type:'Acquisto',date:x.date,amount:x.qty*x.unitCost})),...state.sales.map(x=>({...x,type:'Vendita',date:x.date,amount:x.qty*x.unitPrice}))].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,5);return arr.length?`<div class="card list">${arr.map(x=>`<div class="row"><div><strong>${x.type} · ${esc(product(x.productId)?.name||'Prodotto eliminato')}</strong><small class="muted">${x.date} · ${x.qty} pz.</small></div><b>${money(x.amount)}</b></div>`).join('')}</div>`:empty('Non ci sono ancora movimenti. Registra il primo acquisto.')}
function productsPage(){let arr=state.products.filter(p=>[p.name,p.brand,p.category,p.fragrance].map(v=>String(v||'')).join(' ').toLowerCase().includes(searchTerm.toLowerCase()));return `${title('Catalogo prodotti',`${state.products.length} prodotti registrati`,`<button class="btn primary small" data-action="add-product">＋ Aggiungi</button>`)}<input class="search" id="search" placeholder="Cerca prodotto, marca o categoria…" value="${esc(searchTerm)}"><div class="list">${arr.map(p=>`<div class="item">${p.imageData?`<img class="product-thumb" src="${p.imageData}" alt="">`:''}<div class="item-main"><strong>${esc(p.name)}</strong><small>${esc(p.brand||'Senza marca')} · ${esc(p.category||'Senza categoria')} · ${esc(p.format||'Formato non indicato')}${p.fragrance?' · Fragranza: '+esc(p.fragrance):''}</small><small>Disponibili: ${available(p.id)} · Costo medio: ${money(costOf(p))}</small>${(()=>{const linked=state.marketProducts.filter(m=>m.linkedProductId===p.id||(p.ean&&m.ean===p.ean));const shops=[...new Set(linked.flatMap(m=>state.marketPrices.filter(r=>r.marketProductId===m.id).map(r=>r.store)))];return linked.length?`<small class="muted">Collegato ai prezzi di ${shops.length?esc(shops.join(', ')):'nessun negozio ancora rilevato'}</small>`:''})()}</div><div style="text-align:right"><div class="price">${money(p.sellPrice)}</div><small class="muted">Rivendita</small><div style="margin-top:7px"><div class="row" style="justify-content:flex-end;gap:6px"><button class="btn secondary small" data-action="edit-product" data-id="${p.id}">Apri</button><button class="btn danger small" data-action="delete-product" data-id="${p.id}" aria-label="Elimina ${esc(p.name)}">Elimina</button></div></div></div></div>`).join('')||empty('Nessun prodotto trovato. Aggiungi il primo prodotto.')}</div>`}
function pricesPage(){const arr=[...state.prices].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));return `${title('Confronto prezzi','Rilevazioni per supermercato e storico',`<button class="btn primary small" data-action="add-price">＋ Prezzo</button>`)}<div class="card"><h3>Prezzi più recenti</h3>${arr.length?`<div class="list">${arr.slice(0,30).map(x=>`<div class="row"><div><strong>${esc(product(x.productId)?.name||'Prodotto')}</strong><small>${esc(x.store)} · ${x.date} · ${x.promo?'Promozione':'Ordinario'}</small><small>${x.quantity||1} ${esc(x.unit||'pz.')} · ${x.source||'Fonte non indicata'}</small></div><b class="price">${money(x.price)}</b></div>`).join('')}</div>`:empty('Registra i prezzi dei supermercati per iniziare i confronti.')}</div><div class="card"><h3>Come confrontare</h3><p class="sub">Il confronto è affidabile se formato, quantità e unità di misura coincidono. Le rilevazioni sono manuali e datate: non vengono presentate come prezzi aggiornati automaticamente.</p></div>`}
function stockPage(){const rows=state.products.map(p=>({p,q:available(p.id)})).filter(x=>x.q!==0||state.products.length);return `${title('Magazzino','Giacenze e valore delle scorte',`<button class="btn secondary small" data-action="add-adjustment">± Rettifica</button>`)}<div class="stats"><div class="stat"><label>Referenze</label><strong>${state.products.length}</strong></div><div class="stat"><label>Pezzi disponibili</label><strong>${rows.reduce((s,x)=>s+x.q,0)}</strong></div></div><div class="section-label">GIACENZE</div><div class="list">${rows.map(({p,q})=>`<div class="item">${p.imageData?`<img class="product-thumb" src="${p.imageData}" alt="">`:''}<div class="item-main"><strong>${esc(p.name)}</strong><small>${esc(p.category||'')} · Costo medio ${money(costOf(p))}</small></div><div style="text-align:right"><strong class="${q<=0?'danger-text':'green'}">${q}</strong><small class="muted">pezzi</small></div></div>`).join('')||empty('Il magazzino è vuoto.')}</div>`}
function morePage(){return `${title('Gestione','Strumenti e impostazioni')}<div class="list">${[['amazon','📦','Catalogo Amazon','Prodotti trovati e offerte da valutare'],['supermarkets','🏪','Catalogo supermercati','Prodotti e prezzi per punto vendita'],['compare','⇄','Confronto prezzi','Amazon e tutti i supermercati'],['purchases','🛒','Acquisti','Lotti, costi e fornitori'],['sales','↗','Vendite','Ricavi e margini'],['offers','％','Offerte','Promozioni e convenienza'],['reports','▥','Report','Risultati e statistiche'],['settings','⚙','Impostazioni','Budget, categorie e supermercati'],['backup','⇧','Backup e ripristino','Esporta o importa i tuoi dati']].map(([id,ico,t,s])=>`<button class="item" data-page="${id}" style="text-align:left"><span style="font-size:23px">${ico}</span><span class="item-main"><strong>${t}</strong><small>${s}</small></span><b>›</b></button>`).join('')}</div><div class="card"><h3>Stato archivio</h3><div class="row"><span class="muted">Salvataggio locale</span><span class="pill ${storageReady ? 'good' : 'warn'}">${storageReady ? 'Attivo' : 'Non disponibile'}</span></div><p class="sub">I dati sono conservati su questo dispositivo tramite IndexedDB. Per usare più dispositivi serve configurare un servizio cloud personale.</p></div>`}

function couponCalculation(item){
 const value=Number(item?.couponValue),type=item?.couponType||'percent',target=item?.couponAppliesTo||'subscribePrice';
 const base=Number(item?.[target]);
 if(!Number.isFinite(value)||value<=0||!Number.isFinite(base)||base<=0)return null;
 const discount=type==='fixed'?Math.min(value,base):Math.min(base,base*Math.min(value,100)/100);
 if(discount<=0)return null;
 return {target,base,discount,effectivePrice:Math.max(0,base-discount),type,value,note:String(item?.couponNote||'').trim()};
}
function priceSavingsRow(label,current,regular,shipping=0){
 const c=Number(current),r=Number(regular),s=Math.max(0,Number(shipping)||0);
 if(!Number.isFinite(c)||!Number.isFinite(r)||c<=0||r<=0||c>=r)return '';
 const saving=r-c,pct=(saving/(r+s))*100;
 return `<div class="row subrow"><span class="muted">Risparmio ${label.toLowerCase()} vs ordinario</span><b class="green">${money(saving)} · ${pct.toFixed(2).replace('.',',')}%</b></div>`;
}
function amazonPage(){
 const rows=[...state.amazonItems].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
 return `${title('Catalogo Amazon','Offerte individuate e prodotti da valutare',`<button class="btn primary small" data-action="add-amazon">＋ Prodotto Amazon</button>`)}
 <div class="notice">Registra separatamente offerta, acquisto una tantum e Iscriviti e Risparmia. Se inserisci il contenuto totale e la relativa unità, viene mostrato il costo per 100 ml per i prodotti in millilitri, per litro per i prodotti in litri e per chilogrammo per i prodotti in grammi o chilogrammi; altrimenti il costo è calcolato per pezzo.</div>
 <div class="list">${rows.map(x=>{
  const q=Math.max(1,num(x.packQty)||1),ship=num(x.shipping),measureQty=x.contentQty!==''&&x.contentQty!=null?quantityNum(x.contentQty):q,measureUnit=x.contentQty!==''&&x.contentQty!=null?(x.contentUnit||'pz'):'pz';
  const pieceUnit=(v)=>v>0?`${money((v+ship)/q)} / ${esc(x.unitLabel||'pezzo')}`:'—';
  const measureUnitPrice=(v)=>{if(v<=0||x.contentQty==null||x.contentQty==='')return null;const normalized=unitPrice(v+ship,measureQty,measureUnit);return normalized?`${money(normalized.value)} ${normalized.label}`:null};
  const one=num(x.oneTimePrice),sub=num(x.subscribePrice),offer=num(x.offerPrice),coupon=couponCalculation(x);
  const costRows=(label,v)=>`<div class="row"><span>Costo per ${label}</span><b>${pieceUnit(v)}</b></div>${measureUnitPrice(v)?`<div class="row subrow"><span class="muted">Costo per unità di misura</span><b>${measureUnitPrice(v)}</b></div>`:''}`;
  return `<div class="card catalog-card">${x.imageData?`<img class="catalog-photo" src="${x.imageData}" alt="Foto ${esc(x.name)}">`:''}<strong class="catalog-name">${esc(x.name)}</strong><small class="muted catalog-meta">${esc(x.brand||'Marca non indicata')} · ${esc(x.category||'Categoria non indicata')} · ${esc(x.format||'Formato non indicato')} · ${q} ${esc(x.unitLabel||'pezzi')} per confezione</small>${x.fragrance?`<small class="muted catalog-meta">Fragranza / variante: ${esc(x.fragrance)}</small>`:''}<small class="muted catalog-meta">Catalogo principale: ${product(x.linkedProductId)?.name?esc(product(x.linkedProductId).name):'non collegato'}</small><div class="row"><span>Prezzo ordinario</span><b>${num(x.regularPrice)>0?money(x.regularPrice):'—'}</b></div>${costRows('pezzo',num(x.regularPrice))}<div class="row"><span>Prezzo offerta</span><b>${offer>0?money(offer):'—'}</b></div>${costRows('pezzo',offer)}${priceSavingsRow('Offerta',offer,x.regularPrice,ship)}<div class="row"><span>Una tantum</span><b>${one>0?money(one):'—'}</b></div>${costRows('pezzo',one)}${priceSavingsRow('Una tantum',one,x.regularPrice,ship)}<div class="row"><span>Iscriviti e Risparmia</span><b>${sub>0?money(sub):'—'}</b></div>${costRows('pezzo',sub)}${priceSavingsRow('Iscriviti e Risparmia',sub,x.regularPrice,ship)}${coupon?`<div class="row"><span>Prezzo con coupon (${coupon.type==='fixed'?'sconto fisso':'sconto '+coupon.value+'%'})</span><b>${money(coupon.effectivePrice)}</b></div><div class="row subrow"><span class="muted">Risparmio coupon</span><b class="green">${money(coupon.discount)}${coupon.note?' · '+esc(coupon.note):''}</b></div>${costRows('pezzo',coupon.effectivePrice)}`:''}<small class="muted">Spedizione: ${money(ship)}</small><div class="row"><span class="muted">${esc(x.status||'Da valutare')}</span><div class="row" style="justify-content:flex-end;gap:6px"><button class="btn secondary small" data-action="edit-amazon" data-id="${x.id}">Modifica</button><button class="btn ghost small" data-action="link-amazon" data-id="${x.id}">Collega</button><button class="btn danger small" data-action="delete-amazon" data-id="${x.id}" aria-label="Elimina ${esc(x.name)}">Elimina</button></div></div></div>`;
 }).join('')||empty('Nessun prodotto Amazon. Registra la prima offerta da valutare.')}</div>`;
}
function supermarketsPage(){
 const rows=[...state.marketProducts];
 const stores=normalizedStores([...state.stores,...state.marketPrices.map(x=>x.store)]);
 const latest=arr=>[...arr].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.recordedAt||'').localeCompare(String(a.recordedAt||'')))[0]||null;
 return `${title('Catalogo supermercati','Archivio indipendente dei prodotti rilevati nei negozi',`<button class="btn primary small" data-action="add-market-product">＋ Prodotto</button>`)}
 <div class="notice">Ogni prodotto può avere prezzi indipendenti in più negozi. Registra una rilevazione per ciascun punto vendita: tutte confluiranno automaticamente nel confronto Amazon / supermercati. Lo storico precedente viene conservato.</div>
 <div class="list">${rows.map(x=>{const ps=state.marketPrices.filter(y=>y.marketProductId===x.id);return `<div class="card catalog-card">${x.imageData?`<img class="catalog-photo" src="${x.imageData}" alt="Foto ${esc(x.name)}">`:''}<strong class="catalog-name">${esc(x.name)}</strong><small class="muted catalog-meta">${esc(x.brand||'Marca non indicata')} · ${esc(x.category||'Categoria non indicata')} · ${esc(x.format||'Formato non indicato')} · EAN ${esc(x.ean||'—')}</small>${x.fragrance?`<small class="muted catalog-meta">Fragranza / variante: ${esc(x.fragrance)}</small>`:''}<small class="muted catalog-meta">Catalogo prodotti: ${product(x.linkedProductId)?.name?esc(product(x.linkedProductId).name):'non collegato'}</small><div class="store-price-list">${stores.map(st=>{const rec=ps.filter(y=>String(y.store||'').trim().toLocaleLowerCase('it')===st.toLocaleLowerCase('it'));const f=latest(rec.filter(y=>!y.promo)),pr=latest(rec.filter(y=>y.promo));const has=!!(f||pr);return `<div class="store-price-row"><div class="store-price-info"><b>${esc(st)}</b><small class="muted">Pieno: ${f?money(f.price)+' · '+esc(f.date||''):'non rilevato'}<br>Offerta: ${pr?money(pr.price)+' · '+esc(pr.date||''):'non rilevata'}</small></div><button class="btn ${has?'secondary':'ghost'} small" data-action="market-prices" data-id="${x.id}" data-store="${esc(st)}">${has?'Aggiorna':'＋ Registra'}</button></div>`}).join('')}</div><div class="row"><button class="btn ghost small" data-action="edit-market-product" data-id="${x.id}">Modifica prodotto</button><button class="btn danger small" data-action="delete-market-product" data-id="${x.id}" aria-label="Elimina ${esc(x.name)}">Elimina</button></div></div>`}).join('')||empty('Il catalogo supermercati è vuoto. Aggiungi un prodotto per iniziare.')}</div>`;
}
function comparePage(){
 const valid=(v)=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))&&Number(v)>0;
 const latest=(arr)=>[...arr].sort((x,y)=>String(y.date||'').localeCompare(String(x.date||''))||String(y.recordedAt||'').localeCompare(String(x.recordedAt||'')))[0]||null;
 const rows=state.amazonItems.map(a=>{
  const m=state.marketProducts.find(x=>x.id===a.linkedMarketProductId)||state.marketProducts.find(x=>a.linkedProductId&&x.linkedProductId===a.linkedProductId)||state.marketProducts.find(x=>a.ean&&x.ean&&x.ean===a.ean);
  const q=Math.max(1,Math.floor(num(a.packQty)||1)),ship=num(a.shipping);
  const aq=valid(a.contentQty)?quantityNum(a.contentQty):q,au=valid(a.contentQty)?(a.contentUnit||'pz'):'pz';
  const unit=(v)=>valid(v)?unitPrice(Number(v)+ship,aq,au):null;
  const regular=unit(a.regularPrice),one=unit(a.oneTimePrice),sub=unit(a.subscribePrice),offer=unit(a.offerPrice),coupon=couponCalculation(a),couponUnit=coupon?unit(coupon.effectivePrice):null;
  const referenceSpec=unitSpec(aq,au);
  const compareStores=normalizedStores([...state.stores,...state.marketPrices.map(x=>x.store)]);
  const storeRows=compareStores.map(store=>{
   const ps=m?state.marketPrices.filter(x=>x.marketProductId===m.id&&String(x.store||'').toLocaleLowerCase('it')===store.toLocaleLowerCase('it')):[];
   const compatible=ps.filter(x=>unitSpec(x.quantity,x.unit)?.dimension===referenceSpec?.dimension);
   const full=latest(compatible.filter(x=>!x.promo&&valid(x.price))),promo=latest(compatible.filter(x=>x.promo&&valid(x.price)));
   return {store,full,promo,fullUnit:full?unitPrice(full.price,full.quantity,full.unit):null,promoUnit:promo?unitPrice(promo.price,promo.quantity,promo.unit):null};
  });
  const comparisonLabel=(one||sub||offer||regular)?.label||storeRows.find(x=>x.fullUnit||x.promoUnit)?.fullUnit?.label||storeRows.find(x=>x.promoUnit)?.promoUnit?.label||'€/unità';
  const equivalentTotal=(price)=>{const comparable=convertUnitPrice(price,comparisonLabel);if(!comparable||!referenceSpec||comparable.dimension!==referenceSpec.dimension)return null;const divisor=comparisonLabel==='€/l'||comparisonLabel==='€/kg'?1000:comparisonLabel==='€/100 ml'?100:1;return comparable.value*(referenceSpec.base/divisor)};
  const opts=[
   {label:'Amazon · prezzo ordinario',unit:regular?regular.value:null,total:regular==null?null:Number(a.regularPrice)+ship,note:'Prezzo di riferimento originario',kind:'regular'},
   {label:'Amazon · offerta',unit:offer?offer.value:null,total:offer==null?null:Number(a.offerPrice)+ship,note:'Prezzo promozionale',kind:'offer'},
   {label:'Amazon · una tantum',unit:one?one.value:null,total:one==null?null:Number(a.oneTimePrice)+ship,note:'Acquisto singolo',kind:'amazon'},
   {label:'Amazon · Iscriviti e Risparmia',unit:sub?sub.value:null,total:sub==null?null:Number(a.subscribePrice)+ship,note:'Prezzo con abbonamento',kind:'subscribe'},
   {label:'Amazon · prezzo con coupon',unit:couponUnit?couponUnit.value:null,total:couponUnit==null?null:coupon.effectivePrice+ship,note:coupon?`Coupon applicato a ${coupon.target==='subscribePrice'?'Iscriviti e Risparmia':coupon.target==='oneTimePrice'?'una tantum':'offerta'}`:'Coupon non disponibile',kind:'coupon'},
   ...storeRows.flatMap(r=>[
    {label:`${r.store} · prezzo pieno`,unit:convertUnitPrice(r.fullUnit,comparisonLabel)?.value??null,total:equivalentTotal(r.fullUnit),note:r.full?`Rilevato ${r.full.date}`:'Non rilevato',kind:'full',store:r.store},
    {label:`${r.store} · prezzo in offerta`,unit:convertUnitPrice(r.promoUnit,comparisonLabel)?.value??null,total:equivalentTotal(r.promoUnit),note:r.promo?`Rilevato ${r.promo.date}`:'Non rilevato',kind:'promo',store:r.store}
   ])
  ].filter(x=>x.unit!=null&&x.unit>0);
  const purchaseOpts=opts.filter(x=>x.kind!=='regular');
  const cheapest=purchaseOpts.length?purchaseOpts.reduce((x,y)=>x.unit<=y.unit?x:y):null;
  const savings={offer:valid(a.regularPrice)&&valid(a.offerPrice)?Number(a.regularPrice)-Number(a.offerPrice):null,one:valid(a.regularPrice)&&valid(a.oneTimePrice)?Number(a.regularPrice)-Number(a.oneTimePrice):null,sub:valid(a.regularPrice)&&valid(a.subscribePrice)?Number(a.regularPrice)-Number(a.subscribePrice):null,coupon:coupon&&valid(a.regularPrice)?Number(a.regularPrice)-coupon.effectivePrice:null};
  const savingsReference=Number(a.regularPrice)+ship;
  return {a,m,q,regular,one,sub,offer,coupon,storeRows,opts,cheapest,unitLabel:comparisonLabel,savings,savingsReference};
 });
 return `${title('Confronto prezzi','Amazon e supermercati · costo per singola unità')}
 <div class="notice">Sono mostrati soltanto i prezzi effettivamente registrati. I campi vuoti o pari a zero non entrano nei calcoli. Puoi confrontare tutti i negozi registrati, compreso Acqua &amp; Sapone. Verifica sempre che formato e contenuto siano equivalenti.</div>
 <div class="list">${rows.map(r=>`<div class="card compare-card">
  <div class="compare-head">${r.a.imageData?`<img class="compare-thumb" src="${r.a.imageData}" alt="">`:''}<div><strong>${esc(r.a.name)}</strong><small class="muted">${esc(r.a.brand||'')} · ${r.q} ${esc(r.a.unitLabel||'pezzi')} per confezione${r.a.fragrance?' · '+esc(r.a.fragrance):''}</small></div>${r.cheapest?`<span class="pill success-pill">Prezzo più basso: ${money(r.cheapest.unit)} ${r.unitLabel}</span>`:`<span class="pill">Prezzi non disponibili</span>`}</div>
  <div class="compare-table">
   ${r.opts.map(o=>`<div class="compare-line ${r.cheapest===o&&r.opts.length>1?'is-best':''}"><div><b>${esc(o.label)}</b><small>${esc(o.note)}</small></div><div class="compare-values"><b>${money(o.unit)}<small>${r.unitLabel}</small></b><small>${o.total==null?'':money(o.total)+(o.kind==='full'||o.kind==='promo'?` / equivalente a ${r.q} ${esc(r.a.unitLabel||'pezzi')}`:' / confezione Amazon')}</small></div></div>`).join('')||'<div class="empty-state">Non ci sono ancora prezzi validi e confrontabili.</div>'}
  </div>
  ${[r.savings.offer,r.savings.one,r.savings.sub,r.savings.coupon].some(v=>v>0)?`<div class="compare-insight"><b>Risparmio rispetto al prezzo ordinario (${money(r.savingsReference)}${num(r.a.shipping)>0?' inclusa spedizione':''}):</b>${[['Offerta',r.savings.offer],['Una tantum',r.savings.one],['Iscriviti e Risparmia',r.savings.sub],['Con coupon',r.savings.coupon]].filter(([,v])=>v>0).map(([label,v])=>`<div class="row"><span>${label}</span><b>${money(v)} · ${(v/r.savingsReference*100).toFixed(2).replace('.',',')}%</b></div>`).join('')}</div>`:''}
  ${r.one!=null&&r.sub!=null&&r.one>0&&r.sub>0?`<div class="compare-insight">Iscriviti e Risparmia: <b>${money(Math.abs(Number(r.a.oneTimePrice)-Number(r.a.subscribePrice)))}</b> ${Number(r.a.oneTimePrice)>=Number(r.a.subscribePrice)?'in meno':'in più'} per confezione rispetto all'acquisto una tantum.</div>`:''}
  <details class="compare-details"><summary>Dettagli e confronto con i negozi</summary><div class="details-body"><p><b>Amazon</b><br>Prezzo ordinario: ${valid(r.a.regularPrice)?money(r.a.regularPrice):'Non inserito'} · Offerta: ${valid(r.a.offerPrice)?money(r.a.offerPrice):'Non inserita'} · Una tantum: ${valid(r.a.oneTimePrice)?money(r.a.oneTimePrice):'Non disponibile'} · Iscriviti e Risparmia: ${valid(r.a.subscribePrice)?money(r.a.subscribePrice):'Non disponibile'} · Prezzo con coupon: ${r.coupon?money(r.coupon.effectivePrice):'Non disponibile'} · Spedizione: ${money(r.a.shipping)}</p>${r.storeRows.map(st=>`<p><b>${esc(st.store)}</b><br>Prezzo pieno: ${st.full?money(st.full.price)+' ('+st.full.date+')':'non registrato'}<br>Prezzo promozionale: ${st.promo?money(st.promo.price)+' ('+st.promo.date+')':'non registrato'}</p>`).join('')}<p><b>Prodotto associato:</b> ${r.m?esc(r.m.name):'nessuno'}</p><button class="btn secondary small" data-action="link-amazon" data-id="${r.a.id}">Collega al catalogo principale</button></div></details>
 </div>`).join('')||empty('Aggiungi prima un prodotto al catalogo Amazon.')}</div>`;
}

function imagePicker(x){
 const preview=x.imageData?`<img class="product-photo-preview" id="productPhotoPreview" src="${x.imageData}" alt="Foto prodotto">`:'<div class="photo-placeholder" id="productPhotoPreview">Nessuna foto selezionata</div>';
 return `<div class="field full"><label>Foto prodotto (facoltativa)</label><div class="photo-picker-wrap">${preview}<div class="photo-actions"><button class="btn secondary small" type="button" id="chooseProductImage">Scegli dalla galleria</button><button class="btn ghost small" type="button" id="takeProductPhoto">Scatta una foto</button>${x.imageData?'<label class="remove-photo"><input type="checkbox" id="removeProductImage"> Rimuovi foto</label>':''}</div></div><input type="file" id="productImageGallery" accept="image/*" hidden><input type="file" id="productImageCamera" accept="image/*" capture="environment" hidden><small class="muted">“Scegli dalla galleria” apre la libreria Foto o File; “Scatta una foto” avvia la fotocamera. L'immagine viene compressa prima del salvataggio.</small></div>`;
}
let activeImagePreviewUrl='';
function bindImagePicker(){
 const gallery=$('#productImageGallery'),camera=$('#productImageCamera');
 const showFile=file=>{if(!file)return;if(activeImagePreviewUrl)URL.revokeObjectURL(activeImagePreviewUrl);activeImagePreviewUrl=URL.createObjectURL(file);const preview=$('#productPhotoPreview');if(preview)preview.outerHTML=`<img class="product-photo-preview" id="productPhotoPreview" src="${activeImagePreviewUrl}" alt="Anteprima foto">`};
 $('#chooseProductImage')?.addEventListener('click',()=>gallery?.click());
 $('#takeProductPhoto')?.addEventListener('click',()=>camera?.click());
 gallery?.addEventListener('change',()=>{if(gallery.files?.[0]){if(camera)camera.value='';if($('#removeProductImage'))$('#removeProductImage').checked=false;showFile(gallery.files[0])}});
 camera?.addEventListener('change',()=>{if(camera.files?.[0]){if(gallery)gallery.value='';if($('#removeProductImage'))$('#removeProductImage').checked=false;showFile(camera.files[0])}});
 $('#removeProductImage')?.addEventListener('change',e=>{if(e.target.checked){const el=$('#productPhotoPreview');if(el)el.outerHTML='<div class="photo-placeholder" id="productPhotoPreview">La foto verrà rimossa al salvataggio</div>'}});
}
async function readProductImage(existing){
 if($('#removeProductImage')?.checked)return '';
 const file=$('#productImageGallery')?.files?.[0]||$('#productImageCamera')?.files?.[0];if(!file)return existing||'';
 if(!file.type.startsWith('image/')){toast('Seleziona un file immagine valido');return existing||''}
 const max=1200,quality=.74;
 const compress=(image,w,h)=>{const scale=Math.min(1,max/Math.max(w,h));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas non disponibile');ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',quality)};
 try{
  if(typeof createImageBitmap==='function'){
   try{const bitmap=await createImageBitmap(file);try{return compress(bitmap,bitmap.width,bitmap.height)}finally{bitmap.close?.()}}catch(bitmapError){/* fallback FileReader/Image per formati non gestiti */}
  }
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||Error('Lettura immagine non riuscita'));reader.readAsDataURL(file)});
  const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Formato immagine non supportato'));img.src=data});
  return compress(image,image.naturalWidth||image.width,image.naturalHeight||image.height);
 }catch(e){toast('Non riesco a elaborare la foto. Prova un’immagine JPG o PNG.');return existing||''}
}
function unitSpec(q,u){const n=Number(q);if(!Number.isFinite(n)||n<=0)return null;const x=String(u||'').trim().toLowerCase();if(['l','lt','litro','litri'].includes(x))return {base:n*1000,dimension:'volume',label:'€/l'};if(['ml','millilitro','millilitri'].includes(x))return {base:n,dimension:'volume',label:'€/100 ml'};if(['kg','chilogrammo','chilogrammi'].includes(x))return {base:n*1000,dimension:'mass',label:'€/kg'};if(['g','gr','grammo','grammi'].includes(x))return {base:n,dimension:'mass',label:'€/kg'};if(['pz','pz.','pezzi','pezzo','unità','unita'].includes(x))return {base:n,dimension:'count',label:'€/pz'};return null}
function unitPrice(price,qty,unit){const spec=unitSpec(qty,unit);if(!spec||!Number.isFinite(Number(price))||Number(price)<=0)return null;const divisor=spec.label==='€/l'||spec.label==='€/kg'?spec.base/1000:spec.label==='€/100 ml'?spec.base/100:spec.base;return {value:Number(price)/divisor,label:spec.label,dimension:spec.dimension}}
function convertUnitPrice(price,targetLabel){if(!price||!Number.isFinite(Number(price.value)))return null;if(price.label===targetLabel)return price;if(price.dimension==='volume'&&price.label==='€/l'&&targetLabel==='€/100 ml')return {...price,value:price.value/10,label:targetLabel};if(price.dimension==='volume'&&price.label==='€/100 ml'&&targetLabel==='€/l')return {...price,value:price.value*10,label:targetLabel};return null}

function openAmazon(id){
 const x=id?state.amazonItems.find(y=>y.id===id):{};
 showModal(id?'Modifica offerta Amazon':'Nuovo prodotto Amazon',`<div class="form-grid">${field('name','Nome prodotto','text',x.name||'','required',true)}${field('brand','Marca','text',x.brand||'')}${field('category','Categoria','select',selectOpts(state.categories,x.category||state.categories[0]))}${field('format','Formato / confezione','text',x.format||'')}${field('fragrance','Fragranza / variante (facoltativa)','text',x.fragrance||'','list="fragranceSuggestions"')}${field('ean','Codice EAN (facoltativo)','text',x.ean||'')}${field('linkedProductId','Collega al catalogo principale','select',`<option value="">Non collegato</option>${productSuggestions(x).map(({product:p,score})=>`<option value="${p.id}" ${p.id===(x.linkedProductId||'')?'selected':''}>${esc(p.name)} · corrispondenza ${Math.round(score*100)}%</option>`).join('')}`,'',true)}<p class="sub full">${productSuggestionHint(x)}</p>${field('packQty','Numero pezzi nella confezione','number',x.packQty??1,'min="1" step="1"')}${field('unitLabel','Unità (es. ricariche, flaconi, capsule)','text',x.unitLabel||'pezzi')}${field('contentQty','Contenuto totale confezione','number',x.contentQty??'','min="0.001" step="0.001"')}${field('contentUnit','Unità di misura contenuto','select',selectOpts(['pz','ml','l','g','kg'],x.contentUnit||'pz'))}${field('regularPrice','Prezzo ordinario Amazon (€)','number',x.regularPrice??'','min="0" step="0.01"')}${field('offerPrice','Prezzo in offerta Amazon (€)','number',x.offerPrice??'','min="0" step="0.01"')}${field('oneTimePrice','Prezzo acquisto una tantum (€) — se disponibile','number',x.oneTimePrice??'','min="0" step="0.01"')}${field('subscribePrice','Prezzo Iscriviti e Risparmia (€) — se disponibile','number',x.subscribePrice??'','min="0" step="0.01"')}<div class="field full"><label>Coupon (facoltativo)</label></div>${field('couponType','Tipo coupon','select',`<option value="percent" ${(x.couponType||'percent')==='percent'?'selected':''}>Percentuale (%)</option><option value="fixed" ${x.couponType==='fixed'?'selected':''}>Importo fisso (€)</option>`)}${field('couponValue','Valore coupon','number',x.couponValue??'','min="0" step="0.01"')}${field('couponAppliesTo','Applicato a','select',`<option value="subscribePrice" ${(x.couponAppliesTo||'subscribePrice')==='subscribePrice'?'selected':''}>Iscriviti e Risparmia</option><option value="oneTimePrice" ${x.couponAppliesTo==='oneTimePrice'?'selected':''}>Acquisto una tantum</option><option value="offerPrice" ${x.couponAppliesTo==='offerPrice'?'selected':''}>Prezzo in offerta</option>`)}${field('couponNote','Condizioni coupon (es. solo primo ordine)','text',x.couponNote||'')}${field('shipping','Spedizione (€)','number',x.shipping??'0','min="0" step="0.01"')}${field('url','Link prodotto Amazon','url',x.url||'','',true)}${field('status','Stato prodotto','select',selectOpts(['Da valutare','Conveniente','Da attendere','Acquistato','Non conveniente'],x.status||'Da valutare'))}${field('notes','Note','textarea',x.notes||'','',true)}</div>${imagePicker(x)}<datalist id="fragranceSuggestions"><option value="Lavanda e campanule"><option value="Vaniglia"><option value="Cocco"><option value="Fiori di cotone"><option value="Muschio bianco"><option value="Agrumi"><option value="Frutti rossi"><option value="Talco"><option value="Neutro / senza profumo"></datalist><div class="card" id="amazonUnitPreview" style="margin-top:12px"><b>Prezzo per singola unità</b><div class="row"><span>Prezzo ordinario</span><b id="unitRegularPreview">—</b></div><div class="row"><span>Offerta</span><b id="unitOfferPreview">—</b></div><div class="row"><span>Una tantum</span><b id="unitOnePreview">—</b></div><div class="row"><span>Iscriviti e Risparmia</span><b id="unitSubPreview">—</b></div><div class="row"><span>Prezzo confezione dopo coupon</span><b id="couponPricePreview">—</b></div><div class="row"><span>Prezzo ordinario per unità di misura</span><b id="measureRegularPreview">—</b></div><div class="row"><span>Offerta per unità di misura</span><b id="measureOfferPreview">—</b></div><div class="row"><span>Una tantum per unità di misura</span><b id="measureOnePreview">—</b></div><div class="row"><span>Abbonamento per unità di misura</span><b id="measureSubPreview">—</b></div><small class="muted">Ogni prezzo è facoltativo. Inserisci il contenuto totale della confezione (es. 1,2 l) per ottenere €/100 ml, €/l o €/kg in base all’unità inserita; altrimenti usa il conteggio dei pezzi.</small></div>`,async()=>{const d=formData();if(!d.name?.trim())return toast('Inserisci il nome del prodotto');if(!Number.isInteger(Number(d.packQty))||num(d.packQty)<1||['regularPrice','offerPrice','oneTimePrice','subscribePrice','shipping','couponValue'].some(k=>d[k]!==''&&num(d[k])<0)||(d.couponType==='percent'&&d.couponValue!==''&&num(d.couponValue)>100)||(d.couponValue!==''&&d.couponValue!=='0'&&num(d[d.couponAppliesTo])<=0)|| (d.contentQty!==''&&num(d.contentQty)<=0))return toast('Inserisci un numero intero di pezzi e controlla contenuto e prezzi');const imageData=await readProductImage(x.imageData);const q=Math.max(1,Math.floor(num(d.packQty)||1)),obj={...x,...d,linkedProductId:d.linkedProductId||'',id:x.id||uid(),imageData,contentQty:d.contentQty===''?'':quantityNum(d.contentQty),packQty:q,regularPrice:num(d.regularPrice),offerPrice:num(d.offerPrice),oneTimePrice:num(d.oneTimePrice),subscribePrice:num(d.subscribePrice),couponType:d.couponType||'percent',couponValue:d.couponValue===''?'':num(d.couponValue),couponAppliesTo:d.couponAppliesTo||'subscribePrice',couponNote:d.couponNote||'',shipping:num(d.shipping),updatedAt:new Date().toISOString()};if(x.id)state.amazonItems=state.amazonItems.map(y=>y.id===x.id?obj:y);else state.amazonItems.push(obj);await persist();$('#modal').close();render();toast('Prodotto Amazon salvato')});
 bindProductLinkSuggestions('linkedProductId',['name','brand','fragrance','format','category'],x.linkedProductId||'');
 const updatePreview=()=>{const f=$('#modalForm'),q=Math.max(1,num(f.elements.packQty.value)||1),ship=num(f.elements.shipping.value),cq=f.elements.contentQty.value,cu=f.elements.contentUnit.value;for(const [fieldName,target] of [['regularPrice','unitRegularPreview'],['offerPrice','unitOfferPreview'],['oneTimePrice','unitOnePreview'],['subscribePrice','unitSubPreview']]){const v=f.elements[fieldName].value;$('#'+target).textContent=v!==''?money((num(v)+ship)/q):'—';const normalized=cq!==''?unitPrice(num(v)+ship,cq,cu):null;const map={regularPrice:'measureRegularPreview',offerPrice:'measureOfferPreview',oneTimePrice:'measureOnePreview',subscribePrice:'measureSubPreview'};$('#'+map[fieldName]).textContent=v!==''&&normalized?`${money(normalized.value)} ${normalized.label}`:'—'}const couponValue=f.elements.couponValue?.value,target=f.elements.couponAppliesTo?.value,base=Number(f.elements[target]?.value);if(couponValue!==''&&Number.isFinite(base)&&base>0){const raw=Number(couponValue),discount=f.elements.couponType.value==='fixed'?Math.min(base,raw):Math.min(base,base*Math.min(raw,100)/100);$('#couponPricePreview').textContent=raw>0?money(base-discount):'—'}else $('#couponPricePreview').textContent='—'};
 ['packQty','shipping','regularPrice','offerPrice','oneTimePrice','subscribePrice','contentQty','contentUnit','couponValue','couponType','couponAppliesTo'].forEach(n=>{const el=$('#modalForm').elements[n];el?.addEventListener('input',updatePreview);el?.addEventListener('change',updatePreview)});updatePreview();
}
function openMarketProduct(id){
 const x=id?state.marketProducts.find(y=>y.id===id):{};
 const eanMatch=state.products.find(p=>x.ean&&String(p.ean||'').trim()===String(x.ean).trim());
 const suggestions=productSuggestions(x);
 const suggestedLink=x.linkedProductId||eanMatch?.id||'';
 const createOption='__create_main_product__';
 const linkOptions=`<option value="">Nessun collegamento</option>${suggestions.map(({product:p,score})=>`<option value="${p.id}" ${p.id===suggestedLink?'selected':''}>${esc(p.name)} · corrispondenza ${Math.round(score*100)}%${p.ean?' · EAN '+esc(p.ean):''}</option>`).join('')}<option value="${createOption}">＋ Crea nuovo prodotto nel catalogo principale e collega</option>`;
 const linkHint=state.products.length
  ? '<p class="sub full">Seleziona un prodotto già esistente oppure crea una nuova scheda nel catalogo principale. Il collegamento permette di riutilizzare la stessa anagrafica tra catalogo, magazzino e confronti.</p>'
  : '<p class="sub full">Il catalogo principale è ancora vuoto: scegli “Crea nuovo prodotto…” per generare automaticamente la scheda e collegarla a questo prodotto supermercato.</p>';
 showModal(id?'Modifica prodotto supermercato':'Nuovo prodotto supermercato',`<div class="form-grid">${field('name','Nome prodotto','text',x.name||'','required',true)}${field('brand','Marca','text',x.brand||'')}${field('format','Formato / confezione','text',x.format||'')}${field('ean','Codice EAN (facoltativo)','text',x.ean||'')}${field('category','Categoria','select',selectOpts(state.categories,x.category||state.categories[0]))}${field('linkedProductId','Collega al catalogo prodotti','select',linkOptions,'',true)}${linkHint}<p class="sub full">${productSuggestionHint(x)}</p>${field('fragrance','Fragranza / variante (facoltativa)','text',x.fragrance||'','list="fragranceSuggestions"')}${field('notes','Note','textarea',x.notes||'','',true)}</div>${imagePicker(x)}<div><datalist id="fragranceSuggestions"><option value="Lavanda e campanule"><option value="Vaniglia"><option value="Cocco"><option value="Fiori di cotone"><option value="Muschio bianco"><option value="Agrumi"><option value="Frutti rossi"><option value="Talco"><option value="Neutro / senza profumo"></datalist></div>`,async()=>{
  const d=formData();
  if(!d.name?.trim())return toast('Inserisci il nome del prodotto');
  const imageData=await readProductImage(x.imageData);
  const ean=String(d.ean||'').trim();
  let linkedProductId=d.linkedProductId||state.products.find(p=>ean&&String(p.ean||'').trim()===ean)?.id||x.linkedProductId||'';
  if(d.linkedProductId===createOption){
   const duplicate=state.products.find(p=>ean&&String(p.ean||'').trim()===ean);
   if(duplicate){
    linkedProductId=duplicate.id;
   }else{
    const mainProduct={id:uid(),name:d.name.trim(),brand:d.brand||'',format:d.format||'',ean,category:d.category||state.categories[0],fragrance:d.fragrance||'',notes:d.notes||'',imageData,baseCost:0,sellPrice:0};
    state.products.push(mainProduct);
    linkedProductId=mainProduct.id;
   }
  }
  const obj={...x,...d,name:d.name.trim(),ean,linkedProductId,imageData,id:x.id||uid()};
  if(x.id)state.marketProducts=state.marketProducts.map(y=>y.id===x.id?obj:y);else state.marketProducts.push(obj);
  await persist();$('#modal').close();render();toast(linkedProductId?'Prodotto supermercato salvato e collegato':'Prodotto supermercato salvato');
 });
 bindProductLinkSuggestions('linkedProductId',['name','brand','fragrance','format','category'],x.linkedProductId||'',createOption,'＋ Crea nuovo prodotto nel catalogo principale e collega');
}
function bindPricePreview(){
 const form=$('#modalForm'),price=form?.elements.price,quantity=form?.elements.quantity,unit=form?.elements.unit,target=$('#recordUnitPreview');
 if(!price||!quantity||!unit||!target)return;
 const update=()=>{const result=unitPrice(num(price.value),quantityNum(quantity.value),unit.value);target.textContent=price.value!==''&&result?`${money(result.value)} ${result.label}`:'—'};
 [price,quantity,unit].forEach(el=>{el.addEventListener('input',update);el.addEventListener('change',update)});update();
}
function openMarketPrice(marketProductId,selectedStore=''){
 const m=state.marketProducts.find(x=>x.id===marketProductId);
 if(!m)return toast('Prodotto supermercato non trovato');
 const stores=normalizedStores([...state.stores,...state.marketPrices.map(x=>x.store)]);
 const storeOptions=`<option value="">Seleziona un negozio</option>${selectOpts(stores,selectedStore)}`;
 showModal('Registra prezzo supermercato',`<div class="form-grid">${field('marketProductId','Prodotto','select',`<option value="${m.id}" selected>${esc(m.name)}</option>`,'',true)}${field('store','Supermercato','select',storeOptions,'required')}${field('price','Prezzo rilevato (€)','number','','required min="0" step="0.01"')}${field('promo','Tipo prezzo','select','<option value="false">Prezzo pieno / ordinario</option><option value="true">Prezzo promozionale</option>')}${field('date','Data rilevazione','date',new Date().toISOString().slice(0,10))}${field('startDate','Inizio promozione','date','')}${field('endDate','Fine promozione','date','')}${field('source','Fonte','select',selectOpts(['Volantino','Negozio','Sito ufficiale','Scontrino','Altro']))}${field('quantity','Quantità confezione','number','1','min="0.001" step="0.001"')}${field('unit','Unità di misura','select',selectOpts(['pz.','g','kg','ml','l']))}</div><div class="card unit-price-preview">Costo normalizzato: <b id="recordUnitPreview">—</b><small class="muted">Calcolato automaticamente in base a quantità e unità inserite.</small></div>`,async()=>{const d=formData();if(!d.marketProductId||!d.store||d.price===''||num(d.price)<=0||quantityNum(d.quantity)<=0)return toast('Seleziona il negozio e inserisci prezzo e quantità validi');state.marketPrices.push({...d,id:uid(),price:num(d.price),quantity:quantityNum(d.quantity),promo:d.promo==='true',recordedAt:new Date().toISOString()});await persist();$('#modal').close();render();toast('Prezzo supermercato registrato')});bindPricePreview()
}
function linkAmazon(id){
 const a=state.amazonItems.find(x=>x.id===id);if(!a)return;
 const suggestions=productSuggestions(a);const opts=`<option value="">Non collegato</option>${suggestions.map(({product:p,score})=>`<option value="${p.id}" ${p.id===(a.linkedProductId||'')?'selected':''}>${esc(p.name)} · ${Math.round(score*100)}%</option>`).join('')}`;
 showModal('Collega al catalogo principale',`<div class="field"><label>Prodotto Amazon</label><p><b>${esc(a.name)}</b></p></div>${field('linkedProductId','Prodotto corrispondente','select',opts,'',true)}<p class="sub">${productSuggestionHint(a)}</p><p class="sub">Dopo il collegamento, il confronto userà i prezzi dei prodotti supermercato associati alla stessa scheda principale. Non serve il codice EAN.</p>`,async()=>{const d=formData();a.linkedProductId=d.linkedProductId||'';const linkedMarket=state.marketProducts.find(m=>m.linkedProductId===a.linkedProductId);a.linkedMarketProductId=linkedMarket?.id||'';await persist();$('#modal').close();render();toast(a.linkedProductId?'Prodotti collegati al catalogo principale':'Collegamento rimosso')});
}
function modulePage(which){if(which==='purchases')return listTransactions('Acquisti',state.purchases,'add-purchase',x=>money(x.qty*x.unitCost),x=>`Costo unitario ${money(x.unitCost)} · ${esc(x.store||'')}`);if(which==='sales')return listTransactions('Vendite',state.sales,'add-sale',x=>money(x.qty*x.unitPrice),x=>`Margine ${money(x.profit)} · ${esc(x.channel||'')}`);if(which==='offers')return `${title('Offerte','Promozioni registrate',`<button class="btn primary small" data-action="add-price">＋ Offerta</button>`)}${pricesPageOffers()}`;if(which==='reports')return reportsPage();if(which==='settings')return settingsPage();if(which==='backup')return backupPage();return home()}
function listTransactions(name,arr,act,amount,detail){return `${title(name,`${arr.length} registrazioni`,`<button class="btn primary small" data-action="${act}">＋ Nuova</button>`)}${arr.length?`<div class="list">${[...arr].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).map(x=>`<div class="item"><div class="item-main"><strong>${esc(product(x.productId)?.name||'Prodotto')}</strong><small>${x.date} · ${x.qty} pezzi</small><small>${detail(x)}</small></div><b class="price">${amount(x)}</b></div>`).join('')}</div>`:empty('Nessuna registrazione presente.')}`}
function pricesPageOffers(){const arr=state.prices.filter(x=>x.promo);return arr.length?`<div class="list">${arr.map(x=>`<div class="item"><div class="item-main"><strong>${esc(product(x.productId)?.name||'Prodotto')}</strong><small>${esc(x.store)} · ${x.date} · fino al ${x.endDate||'non indicato'}</small></div><b>${money(x.price)}</b></div>`).join('')}</div>`:empty('Non hai ancora registrato offerte.')}
function reportsPage(){const rev=state.sales.reduce((s,x)=>s+x.qty*x.unitPrice,0),profit=state.sales.reduce((s,x)=>s+x.profit,0),cost=state.purchases.reduce((s,x)=>s+x.qty*x.unitCost,0),stock=state.products.reduce((s,p)=>s+Math.max(0,available(p.id))*costOf(p),0);const best=[...state.products].map(p=>({p,profit:state.sales.filter(x=>x.productId===p.id).reduce((s,x)=>s+x.profit,0)})).sort((a,b)=>b.profit-a.profit).slice(0,5);return `${title('Report','Riepilogo economico complessivo')}<div class="stats"><div class="stat"><label>Ricavi</label><strong>${money(rev)}</strong></div><div class="stat"><label>Utile realizzato</label><strong class="green">${money(profit)}</strong></div><div class="stat"><label>Acquisti</label><strong>${money(cost)}</strong></div><div class="stat"><label>Capitale in scorte</label><strong>${money(stock)}</strong></div></div><div class="card"><h3>Capitale e guadagni</h3><table class="table-like"><tr><td>Capitale iniziale/versato</td><td>${money(state.settings.capital)}</td></tr><tr><td>Utile realizzato dalle vendite</td><td class="green">${money(state.settings.profit)}</td></tr><tr><td>Spese aggiuntive registrate</td><td>${money(state.settings.expenses)}</td></tr><tr><td>Valore stimato delle scorte</td><td>${money(stock)}</td></tr></table><p class="sub">L'utile registrato è il margine delle vendite completate, al netto dei costi extra inseriti nella singola vendita. Il valore delle scorte è una stima al costo medio dei lotti.</p></div><div class="card"><h3>Prodotti più redditizi</h3>${best.length?best.map(x=>`<div class="row"><span>${esc(x.p.name)}</span><b>${money(x.profit)}</b></div>`).join(''):empty('Ancora nessuna vendita.')}</div>`}
function settingsPage(){return `${title('Impostazioni','Parametri del gestionale')}<div class="card"><h3>Capitale e budget</h3><div class="field"><label>Budget di riferimento (€) — lascia vuoto per non impostarlo</label><input id="budget" type="number" min="0" step="0.01" value="${state.settings.budget??''}" placeholder="Es. 100"></div><div class="field"><label>Capitale versato (€)</label><input id="capital" type="number" min="0" step="0.01" value="${state.settings.capital}"></div><div class="field"><label>Modalità budget</label><select id="budgetMode"><option value="flex" ${state.settings.budgetMode==='flex'?'selected':''}>Flessibile — avviso al superamento</option><option value="fixed" ${state.settings.budgetMode==='fixed'?'selected':''}>Fisso — avviso forte, registrazione consentita</option></select></div><div class="field"><label>Gestione ricavi</label><select id="revenueMode"><option value="profit" selected>Separare capitale e utile</option></select></div><button class="btn primary" id="saveSettings">Salva impostazioni</button></div><div class="card"><h3>Supermercati</h3><p class="sub">Elenco usato nei confronti e negli acquisti.</p><div class="row"><span>${state.stores.map(esc).join(' · ')}</span></div><div class="field"><label>Aggiungi supermercato</label><div class="row"><input id="newStore" placeholder="Nome punto vendita"><button class="btn secondary" id="addStore">Aggiungi</button></div></div></div><div class="card"><h3>Categorie</h3><p class="sub">${state.categories.map(esc).join(' · ')}</p><div class="field"><label>Aggiungi categoria</label><div class="row"><input id="newCategory" placeholder="Nuova categoria"><button class="btn secondary" id="addCategory">Aggiungi</button></div></div></div>`}
function backupPage(){return `${title('Backup e ripristino','Proteggi i tuoi dati')}<div class="card"><h3>Esporta backup completo</h3><p class="sub">Scarica prodotti, prezzi, acquisti, vendite, movimenti, impostazioni e anagrafiche in un file JSON.</p><button class="btn primary" id="export">Esporta backup JSON</button></div><div class="card"><h3>Ripristina backup</h3><p class="sub">Il ripristino sostituisce i dati attualmente presenti. Esporta prima un backup aggiornato.</p><input type="file" id="importFile" accept="application/json"><button class="btn danger" id="import">Importa e sostituisci dati</button></div><div class="notice">Cloud non ancora collegato: il backup è manuale e i dati locali restano su questo browser/dispositivo. La configurazione online richiede un progetto database e credenziali personali.</div>`}
function field(name,label,type='text',value='',opts='',full=false){return `<div class="field ${full?'full':''}"><label>${label}</label>${type==='select'?`<select name="${name}" ${opts}>${value}</select>`:type==='textarea'?`<textarea name="${name}" ${opts}>${esc(value)}</textarea>`:`<input name="${name}" type="${type}" value="${esc(value)}" ${opts}>`}</div>`}
function selectOpts(arr,selected=''){return arr.map(x=>`<option value="${esc(x)}" ${x===selected?'selected':''}>${esc(x)}</option>`).join('')}
function showModal(titleText,body,save){$('#modalTitle').textContent=titleText;$('#modalBody').innerHTML=body;modalAction=save;modalSaving=false;$('#modalSave').disabled=false;bindImagePicker();$('#modal').showModal()}
function formData(){return Object.fromEntries(new FormData($('#modalForm')).entries())}
function openProduct(id){const p=id?product(id):{};showModal(id?'Modifica prodotto':'Nuovo prodotto',`<div class="form-grid">${field('name','Nome prodotto','text',p.name||'','required',true)}${field('brand','Marca','text',p.brand||'')}${field('category','Categoria','select',selectOpts(state.categories,p.category||state.categories[0]))}${field('format','Formato / confezione','text',p.format||'')}${field('ean','Codice EAN (facoltativo)','text',p.ean||'')}${field('fragrance','Fragranza / variante (facoltativa)','text',p.fragrance||'','list="fragranceSuggestions"')}${field('baseCost','Costo base (€)','number',p.baseCost??'','step="0.01" min="0"')}${field('sellPrice','Prezzo di rivendita (€)','number',p.sellPrice??'','step="0.01" min="0"')}${field('notes','Note','textarea',p.notes||'', '',true)}</div>${imagePicker(p)}<div><datalist id="fragranceSuggestions"><option value="Lavanda e campanule"><option value="Vaniglia"><option value="Cocco"><option value="Fiori di cotone"><option value="Muschio bianco"><option value="Agrumi"><option value="Frutti rossi"><option value="Talco"><option value="Neutro / senza profumo"></datalist>`,async()=>{const d=formData();if(!d.name?.trim())return toast('Inserisci il nome del prodotto');if(num(d.baseCost)<0||num(d.sellPrice)<0)return toast('I prezzi non possono essere negativi');const ean=String(d.ean||'').trim();if(ean&&state.products.some(existing=>existing.id!==p.id&&String(existing.ean||'').trim()===ean))return toast('Esiste già un prodotto con questo codice EAN');const imageData=await readProductImage(p.imageData);const obj={...p,...d,ean,imageData,id:p.id||uid(),baseCost:num(d.baseCost),sellPrice:num(d.sellPrice)};if(p.id)state.products=state.products.map(x=>x.id===p.id?obj:x);else state.products.push(obj);await persist();$('#modal').close();render();toast('Prodotto salvato')})}
function openPrice(){if(!state.products.length)return toast('Prima aggiungi un prodotto al catalogo');showModal('Registra prezzo',`<div class="form-grid">${field('productId','Prodotto','select',state.products.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join(''),'',true)}${field('store','Supermercato','select',selectOpts(state.stores))}${field('price','Prezzo (€)','number','','required step="0.01" min="0"')}${field('quantity','Quantità confezione','number','1','min="0.001" step="0.001"')}${field('unit','Unità','select',selectOpts(['pz.','g','kg','ml','l']))}${field('date','Data rilevazione','date',new Date().toISOString().slice(0,10))}${field('promo','Tipo prezzo','select','<option value="false">Ordinario</option><option value="true">Promozionale</option>')}${field('endDate','Fine promozione','date','')}${field('source','Fonte','select',selectOpts(['Volantino','Negozio','Sito ufficiale','Scontrino','Altro']))}</div><div class="card unit-price-preview">Costo normalizzato: <b id="recordUnitPreview">—</b><small class="muted">Calcolato automaticamente in base a quantità e unità inserite.</small></div>`,async()=>{const d=formData();if(!d.productId||d.price===''||num(d.price)<=0||quantityNum(d.quantity)<=0)return toast('Inserisci prodotto, prezzo e quantità validi');state.prices.push({...d,id:uid(),price:num(d.price),quantity:quantityNum(d.quantity),promo:d.promo==='true'});await persist();$('#modal').close();render();toast('Prezzo registrato')});bindPricePreview()}
function openPurchase(){if(!state.products.length)return toast('Prima aggiungi un prodotto');showModal('Registra acquisto',`<div class="form-grid">${field('productId','Prodotto','select',state.products.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join(''),'',true)}${field('store','Supermercato','select',selectOpts(state.stores))}${field('qty','Quantità acquistata','number','1','min="1" step="1"')}${field('unitCost','Costo unitario (€)','number','','required min="0" step="0.01"')}${field('date','Data acquisto','date',new Date().toISOString().slice(0,10))}${field('notes','Note / numero scontrino','text','', '',true)}</div>`,async()=>{const d=formData();if(!d.productId||!Number.isInteger(Number(d.qty))||num(d.qty)<1||num(d.unitCost)<0||d.unitCost==='')return toast('Inserisci una quantità intera e un costo validi');const x={...d,id:uid(),qty:Math.floor(+d.qty),unitCost:num(d.unitCost)};state.purchases.push(x);state.movements.push({id:uid(),productId:x.productId,qty:x.qty,date:x.date,reason:'Acquisto',ref:x.id});const budget=state.settings.budget,spent=state.purchases.reduce((s,a)=>s+a.qty*a.unitCost,0);await persist();$('#modal').close();render();toast(budget!=null&&spent>budget?(state.settings.budgetMode==='fixed'?`ATTENZIONE · budget superato di ${money(spent-budget)}`:`Budget superato di ${money(spent-budget)}`):'Acquisto registrato e magazzino aggiornato')})}
function openSale(){if(!state.products.some(p=>available(p.id)>0))return toast('Non ci sono prodotti disponibili a magazzino');const opts=state.products.filter(p=>available(p.id)>0).map(p=>`<option value="${p.id}">${esc(p.name)} (${available(p.id)} disponibili)</option>`).join('');showModal('Registra vendita',`<div class="form-grid">${field('productId','Prodotto','select',opts,'',true)}${field('qty','Quantità venduta','number','1','min="1" step="1"')}${field('unitPrice','Prezzo unitario (€)','number','','required min="0" step="0.01"')}${field('extraCost','Costi aggiuntivi (€)','number','0','min="0" step="0.01"')}${field('date','Data vendita','date',new Date().toISOString().slice(0,10))}${field('channel','Canale','select',selectOpts(['Diretta','Vinted','Marketplace','Altro']))}${field('notes','Note','text','', '',true)}</div><p class="sub">Il costo del venduto viene calcolato con il costo medio ponderato degli acquisti registrati.</p>`,async()=>{const d=formData(),p=product(d.productId),q=Math.floor(+d.qty),have=available(d.productId);if(!p||!Number.isInteger(Number(d.qty))||q<1||q>have||d.unitPrice===''||num(d.unitPrice)<=0||num(d.extraCost)<0)return toast('Quantità, prezzo o costi non validi; verifica anche le scorte disponibili.');const unit=costOf(p),gross=num(q*(num(d.unitPrice)-unit)),profit=num(gross-num(d.extraCost));const x={...d,id:uid(),qty:q,unitPrice:num(d.unitPrice),extraCost:num(d.extraCost),unitCost:unit,profit};state.sales.push(x);state.movements.push({id:uid(),productId:x.productId,qty:-q,date:x.date,reason:'Vendita',ref:x.id});state.settings.profit+=profit;state.settings.expenses+=num(d.extraCost);await persist();$('#modal').close();render();toast(`Vendita registrata · margine ${money(profit)}`)})}
function openAdjustment(){if(!state.products.length)return toast('Aggiungi prima un prodotto');showModal('Rettifica magazzino',`<div class="form-grid">${field('productId','Prodotto','select',state.products.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join(''),' ',true)}${field('qty','Variazione quantità (+/-)','number','0','step="1"')}${field('reason','Motivo','select',selectOpts(['Consumo personale','Danneggiato','Reso','Inventario','Altro']))}${field('date','Data','date',new Date().toISOString().slice(0,10))}</div>`,async()=>{const d=formData(),q=Math.trunc(+d.qty);if(!d.productId||!Number.isInteger(Number(d.qty))||!q)return toast('Seleziona un prodotto e inserisci una variazione intera diversa da zero');if(available(d.productId)+q<0)return toast('La rettifica porterebbe le scorte sotto zero');state.movements.push({id:uid(),productId:d.productId,qty:q,date:d.date,reason:d.reason});await persist();$('#modal').close();render();toast('Magazzino aggiornato')})}
async function deleteCatalogProduct(id){
 const p=product(id);if(!p)return;
 const purchases=state.purchases.filter(x=>x.productId===id).length;
 const sales=state.sales.filter(x=>x.productId===id).length;
 const movements=state.movements.filter(x=>x.productId===id).length;
 const prices=state.prices.filter(x=>x.productId===id).length;
 const detail=`\\n\\nSaranno eliminati anche ${prices} rilevazioni prezzo, ${purchases} acquisti, ${sales} vendite e ${movements} movimenti collegati.`;
 if(!confirm(`Eliminare definitivamente "${p.name}" dal catalogo?${detail} Questa operazione non si può annullare. Esporta prima un backup se vuoi conservare lo storico.`))return;
 state.products=state.products.filter(x=>x.id!==id);
 state.prices=state.prices.filter(x=>x.productId!==id);
 state.purchases=state.purchases.filter(x=>x.productId!==id);
 state.sales=state.sales.filter(x=>x.productId!==id);
 state.movements=state.movements.filter(x=>x.productId!==id);
 state.marketProducts=state.marketProducts.map(x=>x.linkedProductId===id?({...x,linkedProductId:''}):x);
 state.settings.profit=num(state.sales.reduce((sum,x)=>sum+num(x.profit),0));
 state.settings.expenses=num(state.sales.reduce((sum,x)=>sum+num(x.extraCost),0));
 await persist();render();toast('Prodotto e dati collegati eliminati');
}
async function deleteAmazonProduct(id){
 const x=state.amazonItems.find(y=>y.id===id);if(!x)return;
 if(!confirm(`Eliminare "${x.name}" dal Catalogo Amazon? L'operazione non si può annullare.`))return;
 state.amazonItems=state.amazonItems.filter(y=>y.id!==id);
 await persist();render();toast('Prodotto Amazon eliminato');
}
async function deleteMarketProduct(id){
 const x=state.marketProducts.find(y=>y.id===id);if(!x)return;
 const count=state.marketPrices.filter(y=>y.marketProductId===id).length;
 if(!confirm(`Eliminare "${x.name}" dal Catalogo supermercati? Verranno eliminate anche ${count} rilevazioni prezzo e rimosse le associazioni Amazon. L'operazione non si può annullare.`))return;
 state.marketProducts=state.marketProducts.filter(y=>y.id!==id);
 state.marketPrices=state.marketPrices.filter(y=>y.marketProductId!==id);
 state.amazonItems=state.amazonItems.map(y=>y.linkedMarketProductId===id?({...y,linkedMarketProductId:''}):y);
 await persist();render();toast('Prodotto supermercato e rilevazioni eliminati');
}
function bindView(){const search=$('#search');if(search)search.addEventListener('input',e=>{searchTerm=e.target.value;const pos=e.target.selectionStart;render();$('#search')?.focus();$('#search')?.setSelectionRange(pos,pos)});}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.page){page=b.dataset.page;searchTerm='';render();return}const a=b.dataset.action;if(a==='add-product')openProduct();if(a==='edit-product')openProduct(b.dataset.id);if(a==='delete-product')await deleteCatalogProduct(b.dataset.id);if(a==='delete-amazon')await deleteAmazonProduct(b.dataset.id);if(a==='delete-market-product')await deleteMarketProduct(b.dataset.id);if(a==='add-price')openPrice();if(a==='add-purchase')openPurchase();if(a==='add-sale')openSale();if(a==='add-adjustment')openAdjustment();if(a==='add-amazon')openAmazon();if(a==='edit-amazon')openAmazon(b.dataset.id);if(a==='add-market-product')openMarketProduct();if(a==='edit-market-product')openMarketProduct(b.dataset.id);if(a==='market-prices')openMarketPrice(b.dataset.id,b.dataset.store||'');if(a==='link-amazon')linkAmazon(b.dataset.id);if(a==='settings'){page='settings';render()} });
$('#modalSave').addEventListener('click',async e=>{e.preventDefault();if(!modalAction||modalSaving)return;modalSaving=true;$('#modalSave').disabled=true;try{await modalAction()}catch(err){console.error(err);toast('Operazione non completata: '+(err?.message||'errore'));}finally{modalSaving=false;if(!$('#modal').open&&activeImagePreviewUrl){URL.revokeObjectURL(activeImagePreviewUrl);activeImagePreviewUrl='';}if($('#modal').open)$('#modalSave').disabled=false}});
document.querySelectorAll('[data-modal-close]').forEach(b=>b.addEventListener('click',()=>{$('#modal').close();modalAction=null;if(activeImagePreviewUrl){URL.revokeObjectURL(activeImagePreviewUrl);activeImagePreviewUrl='';}}));
$('#modalForm').addEventListener('submit',e=>e.preventDefault());
$('#modal').addEventListener('cancel',()=>{modalAction=null;modalSaving=false;if(activeImagePreviewUrl){URL.revokeObjectURL(activeImagePreviewUrl);activeImagePreviewUrl='';}});$('#backupQuick').addEventListener('click',()=>{page='backup';render()});
$('#view').addEventListener('click',async e=>{if(e.target.id==='saveSettings'){const b=$('#budget').value;if((b!==''&&num(b)<=0)||num($('#capital').value)<0)return toast('Il budget deve essere positivo e il capitale non può essere negativo');state.settings.budget=b===''?null:num(b);state.settings.capital=num($('#capital').value);state.settings.budgetMode=$('#budgetMode').value;state.settings.revenueMode=$('#revenueMode').value;await persist();render();toast('Impostazioni salvate')}if(e.target.id==='addStore'){const v=$('#newStore').value.trim().replace(/\s+/g,' ');if(v&&!state.stores.some(x=>x.toLocaleLowerCase('it')===v.toLocaleLowerCase('it'))){state.stores.push(v);await persist();render();toast('Supermercato aggiunto')}else if(v)toast('Questo supermercato è già presente')}if(e.target.id==='addCategory'){const v=$('#newCategory').value.trim().replace(/\s+/g,' ');if(v&&!state.categories.some(x=>x.toLocaleLowerCase('it')===v.toLocaleLowerCase('it'))){state.categories.push(v);await persist();render();toast('Categoria aggiunta')}else if(v)toast('Questa categoria è già presente')}if(e.target.id==='export')exportBackup();if(e.target.id==='import')importBackup()});
function exportBackup(){const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`catalogo-pro-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('Backup esportato')}
async function importBackup(){
 const file=$('#importFile')?.files?.[0];
 if(!file)return toast('Seleziona un file JSON');
 if(file.size>50*1024*1024)return toast('Il backup supera il limite di 50 MB');
 try{
  const data=JSON.parse(await file.text());
  if(!data||typeof data!=='object'||Array.isArray(data)||!Array.isArray(data.products)||!Array.isArray(data.movements)||
   (data.settings!==undefined&&(!data.settings||typeof data.settings!=='object'||Array.isArray(data.settings)))){
   throw Error('Il file non è un backup Catalogo Pro valido o contiene dati danneggiati');
  }
  const arrays=['products','prices','amazonItems','marketProducts','marketPrices','purchases','sales','movements','stores','categories'];
  if(arrays.some(key=>data[key]!==undefined&&!Array.isArray(data[key])))throw Error('Una o più sezioni del backup non hanno un formato valido');
  const candidate=normalizeState(data);
  const requiredIds=[['products','id'],['amazonItems','id'],['marketProducts','id'],['marketPrices','id'],['prices','id'],['purchases','id'],['sales','id'],['movements','id']];
  for(const [key,idKey] of requiredIds){
   if(candidate[key].some(item=>!item||typeof item!=='object'||Array.isArray(item)))throw Error('La sezione '+key+' contiene record non validi');
   const ids=candidate[key].map(item=>item[idKey]).filter(Boolean);
   if(new Set(ids).size!==ids.length)throw Error('La sezione '+key+' contiene identificativi duplicati');
  }
  if(!confirm('Confermi la sostituzione di tutti i dati attuali? Esporta prima un backup aggiornato se vuoi conservarli.'))return;
  const previous=state;
  state=candidate;
  try{await persist()}catch(error){state=previous;throw error}
  render();
  toast('Backup ripristinato · '+candidate.products.length+' prodotti, '+candidate.amazonItems.length+' prodotti Amazon e '+candidate.marketProducts.length+' prodotti supermercato');
 }catch(error){toast('Impossibile importare: '+(error.message||'backup non valido'))}
}
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
(async()=>{await load();render()})();
