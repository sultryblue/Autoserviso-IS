/* Paprasta naršyklės sąsaja. Sprendimus ir prieigos teises tikrina main.py. */
// Šis failas veikia naršyklėje. Jis paima duomenis iš serverio ir iš jų sudaro puslapio HTML.

// Pagrindiniai kintamieji:
//  S      - iš serverio gauti duomenys (naudotojas, klientai, užsakymai ir t. t.);
//  view   - kuri skiltis dabar rodoma;
//  chosen - atidaryto užsakymo numeris.
let S=null, view='overview', chosen=null;
// E() pakeičia specialius HTML simbolius (<, >, & ir kt.), kad naudotojo įvestas tekstas
// būtų rodomas kaip paprastas tekstas, o ne vykdomas kaip HTML kodas.
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Centus paverčia į eurus lietuvišku formatu, pvz. 12345 -> 123,45 €.
const euro=n=>new Intl.NumberFormat('lt-LT',{style:'currency',currency:'EUR'}).format(n/100);
// Datą 2026-11-16T09:00 parodo be raidės T.
const date=s=>E((s||'').replace('T',' '));
// Vaidmenų pavadinimai, rodomi naudotojui.
const roleName={klientas:'Klientas',vadovas:'Vadovas',vadybininkas:'Vadybininkas',mechanikas:'Mechanikas'};
// Pagalbinės funkcijos HTML elementams kurti:
// mygtuką, būsenos ženkliuką, lentelę, kortelę ir formos laukus.
const button=(text,fn,cls='')=>`<button type="button" class="${cls}" onclick="${fn}">${text}</button>`;
// Spalvotas būsenos ženkliukas: žalias (baigta), geltonas (laukiama), mėlynas (vykdoma), raudonas (atšaukta).
const badge=s=>`<span class="badge ${['Baigtas','Patvirtinta','Patvirtintas','Uždarytas','Sėkmingas'].includes(s)?'good':['Derinamas','Pateikta','Sustabdytas','Laukia'].includes(s)?'wait':['Vykdomas','Vykdomas','Paruoštas'].includes(s)?'blue':['Atšauktas','Atmesta','Neatvyko','Nesėkmingas'].includes(s)?'bad':''}">${E(s)}</span>`;
// Lentelė iš antraščių ir eilučių. Jei eilučių nėra, rodomas pranešimas, kad įrašų nėra.
const table=(heads,rows,emptyMessage='Įrašų dar nėra.')=>rows.length?`<div class="tablewrap" tabindex="0" role="region" aria-label="Duomenų lentelė, galima slinkti horizontaliai"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">${E(emptyMessage)}</div>`;
const card=(title,body)=>`<section class="card"><h2>${title}</h2>${body}</section>`;
const input=(label,name,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${E(value)}" ${extra}></label>`;
const textarea=(label,name,value='')=>`<label>${label}<textarea name="${name}" required>${E(value)}</textarea></label>`;
const select=(label,name,options,value)=>`<label>${label}<select name="${name}" required>${options.map(o=>`<option value="${E(o[0])}" ${String(o[0])===String(value)?'selected':''}>${E(o[1])}</option>`).join('')}</select></label>`;
// Trumpas pranešimas ekrano kampe, kuris po 5 sekundžių dingsta.
function toast(msg,bad=false){const t=document.querySelector('#toast');t.textContent=msg;t.className=bad?'error':'';t.style.display='block';setTimeout(()=>t.style.display='none',5000)}
// Siunčia POST užklausą serveriui (duomenų keitimas). Kartu siunčiamas saugos kodas (CSRF).
// Jei serveris grąžina klaidą, ji metama kaip Error.
async function api(action,data){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':S?.csrf||''},body:JSON.stringify(data)});const v=await r.json();if(!r.ok)throw new Error(v.error);return v}
// Iš naujo paima visus duomenis iš serverio ir perpiešia puslapį.
// Jei naudotojas neprisijungęs (401), rodomas prisijungimo langas.
async function refresh(){const r=await fetch('/api/state');if(r.status===401){S=null;loginPage();return}const data=await r.json();if(!r.ok)throw new Error(data.error||'Nepavyko atnaujinti duomenų.');S=data;if(S.user.role==='mechanikas'&&!['tasks','diagnostics'].includes(view))view='tasks';render()}
// Atlieka veiksmą, atnaujina duomenis ir parodo pranešimą (arba klaidą).
async function act(action,data){try{await api(action,data);await refresh();toast('Pakeitimai išsaugoti.')}catch(e){toast(e.message,true)}}
// Perjungia skiltį.
function go(next,id=null){view=next;chosen=id;render()}
// Prisijungimo langas.
function loginPage(){document.querySelector('#app').innerHTML=`<main class="login card"><div class="brand">AUTOSERVISAS<span>Darbų ir užsakymų valdymas</span></div><h1>Prisijungimas</h1><form id="loginForm">${input('Naudotojo vardas','username','vadybininkas','text','required autocomplete="username"')}${input('Slaptažodis','password','','password','required autocomplete="current-password"')}<div class="error" id="loginError" role="alert"></div><button class="primary">Prisijungti</button></form><p class="hint">Mokomasis prototipas. Naudotojai: klientas, vadybininkas, mechanikas, mechanikas2, vadovas.<br>Demonstracinis slaptažodis: <strong>Demo2026!</strong></p></main>`;document.querySelector('#loginForm').onsubmit=async e=>{e.preventDefault();try{await api('login',Object.fromEntries(new FormData(e.target)));view='overview';await refresh()}catch(error){document.querySelector('#loginError').textContent=error.message}}}
// Atsijungimas.
async function logout(){await api('logout',{});S=null;loginPage()}
// Iššokantis langas su forma. onSave yra funkcija, kuri iškviečiama paspaudus išsaugojimo mygtuką.
// Kol duomenys siunčiami, mygtukas išjungiamas, kad nebūtų paspaustas du kartus.
function modal(title,body,submit,onSave){const d=document.querySelector('#dialog');d.innerHTML=`${button('Uždaryti','closeModal()','close')}<h2 id="dialogTitle">${title}</h2><form id="modalForm">${body}<div class="error" id="formError" role="alert"></div><div class="actions"><button class="primary" type="submit">${submit}</button></div></form>`;d.setAttribute('aria-labelledby','dialogTitle');d.showModal();document.querySelector('#modalForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('[type=submit]');b.disabled=true;try{await onSave(Object.fromEntries(new FormData(e.target)),e.target);closeModal();await refresh();toast('Pakeitimai išsaugoti.')}catch(error){document.querySelector('#formError').textContent=error.message;b.disabled=false}}}
function closeModal(){document.querySelector('#dialog').close()}
// Užsakymų lentelė (naudojama apžvalgoje ir užsakymų sąraše).
function orderTable(list,emptyMessage){return table(['Nr.','Automobilis','Klientas','Būsena',''],list.map(o=>[`U-${String(o.id).padStart(4,'0')}`,`${E(o.plate)}<br><small>${E(o.make)} ${E(o.model)}</small>`,E(o.client_name),badge(o.status),button('Atidaryti',`go('order',${o.id})`)]),emptyMessage)}
// Tekstas, kuriame ieškoma užsakymo: numeris, automobilis ir klientas.
function orderSearchText(o){return `${o.id} U-${String(o.id).padStart(4,'0')} ${o.plate||''} ${o.client_name||''}`.toLowerCase()}
// Pagrindinė piešimo funkcija darbuotojams. Nupiešia meniu ir tada tą skiltį, kuri pasirinkta (view).
// Klientui kviečiama atskira funkcija renderClient.
// Meniu priklauso nuo vaidmens: mechanikas mato tik savo darbus ir diagnostiką,
// o vadovas papildomai mato ataskaitas, naudotojus ir veiksmų žurnalą.
function render(){if(S.user.role==='klientas'){renderClient();return}const mechanic=S.user.role==='mechanikas';const nav=mechanic?[['diagnostics','Mano diagnostika'],['tasks','Mano darbai']]:[['overview','Apžvalga'],['appointments','Vizitai'],['clients','Klientai'],['cars','Automobiliai'],['orders','Užsakymai'],['tasks','Darbai'],['notifications','Pranešimai'],...(S.user.role==='vadovas'?[['reports','Ataskaitos'],['users','Naudotojai'],['audit','Veiksmų žurnalas']]:[])];const titles={diagnostics:'Mano diagnostika',overview:'Serviso apžvalga',appointments:'Vizitų planavimas',clients:'Klientai',cars:'Automobiliai',orders:'Užsakymai',order:'Užsakymo kortelė',tasks:mechanic?'Mano darbai':'Darbų paskirstymas',notifications:'Pranešimai (imitacija)',audit:'Veiksmų žurnalas',reports:'Veiklos ataskaitos',users:'Naudotojai ir pakeitimai'};document.querySelector('#app').innerHTML=`<div class="layout"><aside class="sidebar"><div class="brand">AUTOSERVISAS<span>Darbai ir užsakymai</span></div><nav class="nav">${nav.map(([id,label])=>button(label,`go('${id}')`,view===id||(view==='order'&&id==='orders')?'active':'')).join('')}</nav><div class="profile">${E(S.user.name)}<br><small style="color:#c5d4e5">${roleName[S.user.role]}</small><br>${button('Atsijungti','logout()')}</div></aside><main class="main"><header class="top"><div><h1>${titles[view]||'Servisas'}</h1><p class="muted">${roleName[S.user.role]} · ${new Date().toLocaleDateString('lt-LT')}</p></div><span class="tag">Mokomieji duomenys</span></header><div id="content"></div></main></div>`;const c=document.querySelector('#content');
 // Apžvalga: trys skaičiai ir aktyvių užsakymų sąrašas.
 if(view==='overview'){let active=S.orders.filter(o=>!['Uždarytas','Atšauktas'].includes(o.status));c.innerHTML=`<div class="cards">${card('Aktyvūs užsakymai',`<div class="stat">${active.length}</div>`)}${card('Laukia patvirtinimo',`<div class="stat">${S.estimates.filter(e=>e.status==='Pateikta').length}</div>`)}${card('Patvirtinti vizitai',`<div class="stat">${S.appointments.filter(a=>a.status==='Patvirtintas').length}</div>`)}</div>${card('Dabar vykdomi užsakymai',orderTable(active))}${card('Greiti veiksmai',`<div class="actions">${button('Registruoti vizitą','editAppointment()','primary')}${button('Naujas klientas','editClient()')}${button('Visi darbai',"go('tasks')")}</div>`)}`}
 // Klientų sąrašas su paieška pagal vardą arba telefoną.
 if(view==='clients'){c.innerHTML=card('Klientų sąrašas',`<div class="toolbar"><input id="search" placeholder="Ieškoti pagal vardą arba telefoną" aria-label="Ieškoti kliento">${button('Naujas klientas','editClient()','primary')}</div><div id="results"></div>`);const draw=q=>document.querySelector('#results').innerHTML=table(['Klientas','Kontaktai','Būsena',''],S.clients.filter(x=>(x.name+x.phone).toLowerCase().includes(q.toLowerCase())).map(x=>[E(x.name),`${E(x.phone)}<br><small>${E(x.email)}</small>`,x.active?'Aktyvus':'Archyvuotas',`${button('Keisti',`editClient(${x.id})`)} ${x.active?button('Archyvuoti',`archiveClient(${x.id})`):''}`]),q?'Pagal paieškos kriterijus įrašų nerasta.':undefined);draw('');document.querySelector('#search').oninput=e=>draw(e.target.value)}
 // Automobilių sąrašas.
 if(view==='cars')c.innerHTML=card('Automobilių sąrašas',`<div class="actions">${button('Pridėti automobilį','editCar()','primary')}</div>${table(['Numeris','Automobilis','Metai','Klientas',''],S.cars.map(v=>[E(v.plate),E(v.make+' '+v.model),v.year,E(v.client_name),button('Keisti',`editCar(${v.id})`)]))}`);
 // Vizitų sąrašas. Veiksmų mygtukai rodomi tik patvirtintiems vizitams.
 if(view==='appointments'){c.innerHTML=card('Registruoti vizitai',`<div class="actions">${button('Registruoti vizitą','editAppointment()','primary')}</div>${table(['Laikas','Darbo vieta','Automobilis','Priežastis','Būsena',''],S.appointments.map(a=>[`${date(a.start_at)}<br><small>iki ${E(a.end_at.slice(11))}</small>`,a.bay,E(a.plate),E(a.problem),badge(a.status),a.status==='Patvirtintas'?`${button('Priimti',`arrive(${a.id})`)} ${button('Keisti',`editAppointment(${a.id})`)} ${button('Atšaukti',`visitState(${a.id},'Atšauktas')`)} ${button('Neatvyko',`visitState(${a.id},'Neatvyko')`)}`:button('Peržiūrėti',`visitOrder(${a.id})`)]))}`)}
// Užsakymų sąrašas su paieška.
if(view==='orders'){c.innerHTML=card('Užsakymų sąrašas',`<div class="toolbar"><input id="search" placeholder="Užsakymo nr., automobilis arba klientas" aria-label="Ieškoti užsakymo"></div><div id="results"></div>`);let draw=q=>document.querySelector('#results').innerHTML=orderTable(S.orders.filter(o=>orderSearchText(o).includes(q.toLowerCase())),q?'Pagal paieškos kriterijus įrašų nerasta.':undefined);draw('');document.querySelector('#search').oninput=e=>draw(e.target.value)}
 // Vieno užsakymo kortelė piešiama atskiroje funkcijoje.
 if(view==='order')renderOrder(c);
 // Darbų sąrašas. Vadybininkas gali paskirti mechaniką,
 // o mechanikas gali pradėti, sustabdyti, tęsti arba baigti savo darbą.
 if(view==='tasks'){let tasks=S.tasks.filter(t=>t.status!=='Atšaukta');c.innerHTML=card(mechanic?'Jums paskirti darbai':'Patvirtintų sąmatų darbai',table(['Užsakymas','Darbas','Mechanikas','Būsena','Laikas',''],tasks.map(t=>[`U-${String(t.order_id).padStart(4,'0')}${t.plate?'<br>'+E(t.plate):''}`,E(t.title),E(S.users.find(u=>u.id===t.mechanic_id)?.name||'Nepaskirtas'),badge(t.status),t.minutes+' min',`${!mechanic&&t.status==='Suplanuotas'?button('Paskirti',`assignTask(${t.id})`):''} ${mechanic&&t.status==='Suplanuotas'&&t.mechanic_id?button('Pradėti',`taskState(${t.id},'Vykdomas')`):''} ${mechanic&&t.status==='Vykdomas'?button('Baigti',`taskState(${t.id},'Baigtas')`)+' '+button('Sustabdyti',`taskState(${t.id},'Sustabdytas')`):''} ${mechanic&&t.status==='Sustabdytas'?button('Tęsti',`taskState(${t.id},'Vykdomas')`):''} ${mechanic&&['Vykdomas','Sustabdytas','Baigtas'].includes(t.status)&&!['Uždarytas','Atšauktas'].includes(t.order_status)&&!t.handover_at?button('Papildomas gedimas',`diagnosticEntry(null,${t.id})`):''}`]))) }
 // Šios skiltys taip pat turi savo funkcijas.
 if(view==='diagnostics')renderDiagnostics(c);
 if(view==='reports')renderReports(c);
 if(view==='notifications')renderNotifications(c);
 if(view==='audit')renderAudit(c);
 // Naudotojų paskyros (mato tik vadovas).
 if(view==='users')c.innerHTML=card('Naudotojų paskyros',`<div class="actions">${button('Sukurti paskyrą','newUser()','primary')}</div>${table(['Vardas','Vaidmuo','Būsena',''],S.users.map(u=>[E(u.name),roleName[u.role],u.active?'Aktyvi':'Išjungta',button('Keisti',`editUser(${u.id})`)+(u.active&&u.id!==S.user.id?button('Išjungti',`disableUser(${u.id})`):'')]))}`);
}

// Toliau eina formos (iššokantys langai) duomenims įvesti ir veiksmams patvirtinti.

// Kliento duomenų forma.
function editClient(id){let v=S.user.role==='klientas'?S.client:S.clients.find(x=>x.id===id)||{};modal(id?'Keisti kliento duomenis':'Naujas klientas',`${input('Vardas ir pavardė','name',v.name||'','text','required maxlength="100"')}${input('Telefonas','phone',v.phone||'','tel','required')}${input('El. paštas (neprivalomas)','email',v.email||'','email')}`,'Išsaugoti',d=>api('client_save',{...d,id}))}
// Kliento archyvavimo patvirtinimas.
function archiveClient(id){modal('Archyvuoti klientą','<p>Klientas nebebus siūlomas naujiems vizitams. Jo atliktų darbų istorija išliks.</p>','Archyvuoti',()=>api('client_archive',{id}))}
// Automobilio forma. Klientas savininko nesirenka, nes automobilis priskiriamas jam pačiam.
function editCar(id){let v=S.cars.find(x=>x.id===id)||{};modal(id?'Keisti automobilį':'Pridėti automobilį',`${S.user.role==='klientas'?'':select('Klientas','client_id',S.clients.filter(c=>c.active||c.id===v.client_id).map(c=>[c.id,c.name]),v.client_id)}<div class="grid2">${input('Valstybinis numeris','plate',v.plate||'','text','required')}${input('Pagaminimo metai','year',v.year||2018,'number','min="1950" required')}${input('Markė','make',v.make||'','text','required')}${input('Modelis','model',v.model||'','text','required')}</div>`,'Išsaugoti',d=>api('car_save',{...d,id}))}
// Vizito forma darbuotojui. Keičiant vizitą galima rinktis tik to paties kliento automobilius.
function editAppointment(id){if(S.user.role==='klientas'){clientAppointment(id);return}let v=S.appointments.find(x=>x.id===id)||{},day=new Date(Date.now()+86400000).toISOString().slice(0,10);modal(id?'Keisti vizitą':'Registruoti vizitą',`${select('Automobilis','car_id',S.cars.filter(car=>S.clients.find(c=>c.id===car.client_id)?.active&&(!id||car.client_id===v.client_id)).map(car=>[car.id,`${car.plate} · ${car.make} ${car.model} · ${car.client_name}`]),v.car_id)}<div class="grid2">${input('Pradžia','start_at',v.start_at||day+'T09:00','datetime-local','required')}${input('Pabaiga','end_at',v.end_at||day+'T10:00','datetime-local','required')}</div>${select('Darbo vieta','bay',[[1,'1 darbo vieta'],[2,'2 darbo vieta']],v.bay||1)}${textarea('Kreipimosi priežastis','problem',v.problem||'')}`,'Išsaugoti vizitą',d=>api('appointment_save',{...d,id}))}
// Automobilio priėmimas: įrašoma rida ir sukuriamas užsakymas.
function arrive(id){modal('Priimti automobilį',`${input('Rida, km','mileage','','number','min="0" required')}<p class="muted">Bus sukurtas naujas užsakymas pagal vizito duomenis.</p>`,'Sukurti užsakymą',d=>api('appointment_status',{id,status:'Atvyko',...d}))}
// Vizito būsenos pakeitimo patvirtinimas.
function visitState(id,status){modal('Pakeisti vizito būseną',`<p>Nauja būsena: <strong>${E(status)}</strong>.</p>`,'Patvirtinti',()=>api('appointment_status',{id,status}))}
// Atidaro užsakymą, sukurtą pagal vizitą.
function visitOrder(id){let o=S.orders.find(o=>o.appointment_id===id);if(o)go('order',o.id);else toast('Šiam vizitui užsakymas nesukurtas.')}
// Kuri sąmatos versija dabar rodoma užsakymo kortelėje.
let selectedEstimate=null;
// Sveiką skaičių paverčia į tekstą su tašku, pvz. unitsText(1500,1000) -> "1.5".
const unitsText=(n,scale)=>{const digits=String(n%scale).padStart(String(scale).length-1,'0').replace(/0+$/,'');return String(Math.floor(n/scale))+(digits?'.'+digits:'')};
// Atvirkščiai: įvestą tekstą (pvz. "1,5") paverčia sveiku skaičiumi (1500).
// Skaičiuojama be trupmenų, kad nebūtų apvalinimo klaidų.
function parseUnits(value,places){const text=String(value).trim().replace(',','.');const match=text.match(new RegExp('^([0-9]+)(?:[.]([0-9]{1,'+places+'}))?$'));if(!match)throw new Error('Patikrinkite kiekį arba kainą.');const n=BigInt(match[1])*10n**BigInt(places)+BigInt((match[2]||'').padEnd(places,'0'));if(n>BigInt(Number.MAX_SAFE_INTEGER))throw new Error('Reikšmė per didelė.');return Number(n)}
// Užsakymo sąmatos eilutės, kurias klientas jau patvirtino.
function approvedLines(order_id){const approved=new Set(S.estimates.filter(e=>e.order_id===order_id&&e.status==='Patvirtinta').map(e=>e.id)),ids=new Set(S.lines.filter(l=>approved.has(l.estimate_id)).map(l=>l.origin_line_id||l.id));return S.lines.filter(l=>ids.has(l.id))}
// Ar užsakymą jau galima užbaigti? Tą patį tikrina ir serveris,
// o čia tikriname tik tam, kad nerodytume nereikalingų mygtukų.
function canCompleteOrder(order_id){
 const versions=S.estimates.filter(e=>e.order_id===order_id),approved=approvedLines(order_id),tasks=S.tasks.filter(t=>t.order_id===order_id);
 // Negalima, jei dar yra rengiama arba pateikta sąmata.
 if(versions.some(e=>['Rengiama','Pateikta'].includes(e.status)))return false;
 // Jei nieko nepatvirtinta, galima tik tada, kai klientas atmetė sąmatą.
 if(!approved.length)return !tasks.length&&versions.at(-1)?.status==='Atmesta';
 // Kiekvienas patvirtintas darbas turi būti baigtas.
 const work=approved.filter(l=>l.kind==='Darbas');
 return tasks.length===work.length&&tasks.every(t=>t.status==='Baigtas'&&work.some(l=>l.id===t.line_id));
}
// Sąmatos eilučių lentelė.
function estimateTable(lines){return table(['Tipas','Pavadinimas','Kiekis','Vnt. kaina','Suma','Apimtis'],lines.map(l=>[E(l.kind),E(l.title),unitsText(l.quantity_1000,1000),euro(l.unit_cents),euro(l.line_total_cents),l.origin_line_id?'Anksčiau patvirtinta':'Šios versijos pasiūlymas']))}
// Parodo pasirinktą sąmatos versiją.
function showEstimate(id){selectedEstimate=id;render()}
// Užsakymo kortelė: bendra informacija, mokėjimai, diagnostika, sąmata, versijų istorija ir darbai.
// Tą pačią funkciją naudoja ir klientas, tik jam rodoma mažiau.
function renderOrder(c){
 const client=S.user.role==='klientas',o=S.orders.find(x=>x.id===chosen);if(!o){go('orders');return}
 const versions=S.estimates.filter(e=>e.order_id===o.id),latest=versions.at(-1),e=versions.find(x=>x.id===selectedEstimate)||latest;
 const closed=['Uždarytas','Atšauktas'].includes(o.status),lines=e?S.lines.filter(l=>l.estimate_id===e.id):[],decision=e?S.decisions.find(d=>d.estimate_id===e.id):null;
 const tasks=S.tasks.filter(t=>t.order_id===o.id),diag=client?[]:S.diagnostic_entries.filter(d=>d.order_id===o.id),assignments=client?[]:S.diagnostic_assignments.filter(d=>d.order_id===o.id);
 // Surenkame mygtukus, kuriuos galima rodyti pagal užsakymo būseną.
 let actions='';
 if(!client&&!closed&&!o.handover_at){
   actions+=button('Paskirti diagnostiką',`assignDiagnostic(${o.id})`);
   if(latest?.status==='Rengiama')actions+=button('Keisti rengiamą sąmatą',`editEstimate(${o.id})`,'primary');
   else if(diag.length&&(!latest||!['Rengiama','Pateikta'].includes(latest.status)))actions+=button(latest?'Nauja sąmatos versija':'Parengti sąmatą',`editEstimate(${o.id})`,'primary');
   if(o.status!=='Paruoštas'&&canCompleteOrder(o.id))actions+=button('Automobilis paruoštas',`act('order_ready',{id:${o.id}})`);
   else if(o.status==='Paruoštas'&&canCompleteOrder(o.id))actions+=button(o.balance_cents>0?'Patikrinti atsiėmimo likutį':'Registruoti automobilio perdavimą',`handoverOrder(${o.id})`);
 }
 if(!client&&!closed&&o.status==='Paruoštas'&&o.handover_at&&o.balance_cents===0&&canCompleteOrder(o.id))actions+=button('Uždaryti užsakymą',`closeOrder(${o.id})`);
 c.innerHTML=button('← Užsakymų sąrašas',"go('orders')")+card(`U-${String(o.id).padStart(4,'0')} · ${E(o.plate)}`,`<div class="summary"><div>Būsena<br>${badge(o.status)}</div><div>Rida<strong>${o.mileage} km</strong></div><div>Patvirtinta apimtis<strong>${euro(o.confirmed_total_cents||0)}</strong></div></div><p>Kreipimosi priežastis: ${E(o.problem)}</p><div class="actions">${actions}</div>`);
 c.innerHTML+=paymentCard(o);
 if(!client)c.innerHTML+=card('Diagnostika',table(['Mechanikas','Paskirta','Pabaiga'],assignments.map(d=>[E(S.users.find(u=>u.id===d.mechanic_id)?.name),date(d.assigned_at),d.ended_at?date(d.ended_at):'Aktyvus paskyrimas']))+table(['Data','Rezultatas','Siūlomi darbai'],diag.map(d=>[date(d.created_at),E(d.result),E(d.proposed_works)])));
 // Sąmatos kortelė. Vadybininkas gali pateikti sąmatą klientui, o klientas ją patvirtinti arba atmesti.
 if(e)c.innerHTML+=card(`Sąmata · ${e.version} versija`,`${badge(e.status)}${estimateTable(lines)}<p class="total">Šios versijos suma: <strong>${euro(e.total_cents)}</strong></p>${decision?`<p>Sprendimas: ${E(decision.decision)} · ${date(decision.decided_at)}<br>${E(decision.note)}</p>`:''}<div class="actions">${!client&&!closed&&e.status==='Rengiama'?button('Pateikti klientui',`act('estimate_submit',{id:${e.id}})`,'primary'):''}${client&&!closed&&e.status==='Pateikta'?button('Patvirtinti',`decideEstimate(${e.id},'Patvirtinta')`,'primary')+button('Atmesti',`decideEstimate(${e.id},'Atmesta')`):''}</div><p class="muted">Šioje versijoje rodomi ankstesni patvirtinti ir naujai siūlomi darbai bei detalės. Anksčiau patvirtinta suma antrą kartą nepridedama.</p>`);
 else c.innerHTML+=card('Sąmata','<p>Pateiktos sąmatos dar nėra.</p>');
 c.innerHTML+=card('Versijų istorija',table(['Versija','Būsena','Suma',''],versions.map(v=>[v.version,badge(v.status),euro(v.total_cents),button('Peržiūrėti',`showEstimate(${v.id})`)])));
 c.innerHTML+=card('Patvirtinti darbai',table(['Darbas','Būsena','Trukmė'],tasks.map(t=>[E(t.title),badge(t.status),t.minutes+' min']))+(!client?button('Darbų paskirstymas',"go('tasks')"):'') );
}
// Mokėjimų kortelė: sumos ir mokėjimų istorija.
function paymentCard(o){
 const client=S.user.role==='klientas',history=(S.payments||[]).filter(p=>p.order_id===o.id),locked=!!o.handover_at||['Uždarytas','Atšauktas'].includes(o.status);
 return card('Mokėjimai',`<p class="muted">Mokėjimas (imitacija). Tikri pinigai nepervedami, kortelės duomenys neįvedami. Mokėjimas internetu neprivalomas – galima atsiskaityti atsiimant automobilį.</p><div class="summary"><div>Patvirtinta suma<strong>${euro(o.confirmed_total_cents)}</strong></div><div>Sumokėta<strong>${euro(o.paid_cents)}</strong></div><div>Likutis<strong>${euro(o.balance_cents)}</strong></div><div>Laukia rezultato<strong>${euro(o.reserved_cents)}</strong></div><div>Galima mokėti dabar<strong>${euro(o.available_cents)}</strong></div></div><div class="actions">${button('Atnaujinti mokėjimų būseną','refresh()')}${!locked&&o.available_cents>0?button(client?'Mokėjimas (imitacija)':'Registruoti atsiskaitymą vietoje',`payOrder(${o.id})`,'primary'):''}</div>${o.reserved_cents?'<p>Laukianti suma rezervuota. Pakartotinai jos nemokėkite; laukiama galutinio tiekėjo rezultato.</p>':''}${table(['Laikas','Būdas','Suma','Būsena','Rezultato laikas',''],history.map(p=>[date(p.created_at),p.method==='Internetu'?'Internetu (imitacija)':'Vietoje',euro(p.amount_cents),badge(p.status),date(p.resolved_at),client&&p.method==='Internetu'&&p.status==='Laukia'?button('Imituoti rezultatą',`resolvePayment(${p.id})`):'']))}<p>Automobilio perdavimas: ${o.handover_at?date(o.handover_at):'Dar neužregistruotas'}. ${o.closed_at?'Užsakymas uždarytas: '+date(o.closed_at)+'.':''}</p>`);
}
// Mokėjimo forma. request_key sukuriamas vieną kartą atidarant formą. Jei užklausa
// būtų išsiųsta du kartus, serveris pagal šį raktą supras, kad tai tas pats mokėjimas.
function payOrder(order_id){
 const o=S.orders.find(x=>x.id===order_id),client=S.user.role==='klientas',request_key=crypto.randomUUID();
 modal(client?'Mokėjimas (imitacija)':'Registruoti atsiskaitymą vietoje',`<p>${client?'Galite mokėti avansą arba visą leistiną likutį. Tai tik imitacija.':'Patvirtinkite tik faktiškai servise gautą sumą.'}</p><p>Leistina suma: ${euro(o.available_cents)}.</p>${input('Suma, Eur','amount',unitsText(o.available_cents,100),'text','required inputmode="decimal"')}<p>Laukiantys mokėjimai į šį leistiną likutį neįtraukti.</p>`,client?'Inicijuoti imitaciją':'Užregistruoti',d=>api(client?'payment_start':'payment_local',{order_id,amount_cents:parseUnits(d.amount,2),request_key}));
}
// Demonstracijai: klientas pasirenka, kuo baigsis mokėjimo imitacija.
function resolvePayment(id){modal('Mokėjimo rezultatas (imitacija)',`<p>Pasirinkite imituojamą mokėjimo rezultatą. Tikri pinigai nepervedami.</p>${select('Tiekėjo rezultatas','status',[['Sėkmingas','Sėkmingas'],['Nesėkmingas','Nesėkmingas'],['Laukia','Laukia / ryšio vėlavimas']],'Sėkmingas')}`,'Pritaikyti imitacijos rezultatą',d=>api('payment_mock_result',{id,status:d.status}))}
// Automobilio perdavimas. Jei liko skola, apie tai įspėjama.
function handoverOrder(id){const o=S.orders.find(x=>x.id===id);modal(o.balance_cents>0?'Atsiėmimo likučio patikra':'Automobilio perdavimas',o.balance_cents>0?`<p>Patvirtinkite, kad klientas atvyko atsiimti automobilio. Liko sumokėti ${euro(o.balance_cents)}. Bus sukurtas pranešimas apie likutį; perdavimas leidžiamas tik visiškai atsiskaičius.</p>`:'<p>Patvirtinkite, kad automobilis faktiškai perduotas klientui. Po perdavimo remonto apimtis nebekeičiama.</p>',o.balance_cents>0?'Patikrinti ir pranešti':'Registruoti perdavimą',()=>api('order_handover',{id}))}
// Viena sąmatos eilutė formoje: tipas, pavadinimas, kiekis, kaina ir šalinimo mygtukas.
function lineForm(l={}){return `<div class="line"><select name="kind" aria-label="Eilutės tipas"><option ${l.kind==='Darbas'?'selected':''}>Darbas</option><option ${l.kind==='Detalė'?'selected':''}>Detalė</option></select><input name="title" value="${E(l.title||'')}" placeholder="Siūlomas darbas arba detalė" aria-label="Pavadinimas" required><input type="number" name="quantity" step="0.001" value="${unitsText(l.quantity_1000||1000,1000)}" min="0.001" max="999" aria-label="Kiekis" required><input type="number" step="0.01" min="0" name="price" value="${unitsText(l.unit_cents||0,100)}" aria-label="Vieneto kaina eurais" required><button type="button" onclick="this.parentElement.remove()" aria-label="Pašalinti eilutę">×</button></div>`}
// Sąmatos rengimo forma.
function editEstimate(order_id){
 const latest=S.estimates.filter(e=>e.order_id===order_id).at(-1),draft=latest?.status==='Rengiama'?latest:null;
 const added=draft?S.lines.filter(l=>l.estimate_id===draft.id&&!l.origin_line_id):[{}],approved=approvedLines(order_id);
 const diagnosis=S.diagnostic_entries.filter(d=>d.order_id===order_id);
 modal(draft?'Keisti rengiamą versiją':'Nauja sąmatos versija',`<h3>Mechaniko įrašai</h3>${diagnosis.map(d=>`<p>${E(d.result)}<br><strong>Siūloma:</strong> ${E(d.proposed_works)}</p>`).join('')||'<p>Pirmiausia reikalingas diagnostikos įrašas.</p>'}${approved.length?'<h3>Anksčiau patvirtinta apimtis (nekeičiama)</h3>'+estimateTable(approved):''}<h3>Naujos siūlomos eilutės</h3><p class="muted">Tipas · pavadinimas · kiekis · vieneto kaina eurais.</p><div id="estimateLines">${added.map(lineForm).join('')}</div><button type="button" onclick="document.querySelector('#estimateLines').insertAdjacentHTML('beforeend',lineForm())">Pridėti eilutę</button>`,'Išsaugoti',(_,f)=>{
   // Iš formos surenkame visas eilutes. Kiekį ir kainą paverčiame sveikais skaičiais.
   const lines=[...f.querySelectorAll('.line')].map(n=>({kind:n.querySelector('[name=kind]').value,title:n.querySelector('[name=title]').value,quantity_1000:parseUnits(n.querySelector('[name=quantity]').value,3),unit_cents:parseUnits(n.querySelector('[name=price]').value,2)}));
   selectedEstimate=null;return api('estimate_save',{order_id,...(draft?{id:draft.id}:{}),lines});
 });
}
// Kliento sprendimas dėl sąmatos (patvirtinti arba atmesti).
function decideEstimate(id,status){modal(status==='Patvirtinta'?'Patvirtinti sąmatos versiją':'Atmesti sąmatos versiją',`<p>Sprendimas bus išsaugotas šiai konkrečiai versijai. Jo pakeisti nebegalėsite.</p><label>Pastaba (neprivaloma)<textarea name="decision_note" maxlength="2000"></textarea></label>`,'Išsaugoti sprendimą',d=>api('estimate_decide',{id,status,...d}))}
// Mechaniko paskyrimas diagnostikai.
function assignDiagnostic(order_id){modal('Paskirti diagnostikos mechaniką',select('Aktyvus mechanikas','mechanic_id',S.users.filter(u=>u.role==='mechanikas'&&u.active).map(u=>[u.id,u.name])),'Paskirti',d=>api('diagnostic_assign',{order_id,...d}))}
// Diagnostikos rezultato arba papildomo gedimo įrašymas (mechanikui).
function diagnosticEntry(assignment_id,task_id){modal(task_id?'Papildomas gedimas':'Diagnostikos rezultatas',`${textarea('Nustatytas gedimas / rezultatas','result')}${textarea('Siūlomi darbai','proposed_works')}<p class="muted">Šis įrašas dar nesuteikia leidimo atlikti papildomų darbų. Sąmatą parengs vadybininkas.</p>`,'Išsaugoti',d=>api('diagnostic_add',{...(task_id?{task_id}:{assignment_id}),...d}))}
// Mechaniko skiltis „Mano diagnostika“.
function renderDiagnostics(c){c.innerHTML=card('Aktyvūs diagnostikos paskyrimai',table(['Užsakymas','Automobilis','Kreipimosi priežastis',''],S.diagnostic_assignments.map(d=>[d.order_id,E(d.plate),E(d.problem),button('Įrašyti diagnostiką',`diagnosticEntry(${d.id},null)`)])))+card('Diagnostikos įrašai',table(['Laikas','Rezultatas','Siūlomi darbai'],S.diagnostic_entries.map(d=>[date(d.created_at),E(d.result),E(d.proposed_works)])))}
// Darbo paskyrimas mechanikui.
function assignTask(id){modal('Paskirti mechaniką',select('Mechanikas','mechanic_id',S.users.filter(u=>u.role==='mechanikas'&&u.active).map(u=>[u.id,u.name])),'Paskirti',d=>api('task_assign',{id,...d}))}
// Darbo būsenos keitimas. Pradėti galima iš karto, o stabdant ar baigiant
// reikia įrašyti trukmę ir pastabą.
function taskState(id,status){let t=S.tasks.find(t=>t.id===id);if(status==='Vykdomas')return act('task_status',{id,status});modal(status==='Baigtas'?'Baigti darbą':'Sustabdyti darbą',`${input('Faktinė darbo trukmė, min','minutes',t.minutes||'','number',`min="0" required`)}${textarea(status==='Baigtas'?'Atliktų darbų pastaba':'Sustabdymo priežastis','note',t.note)}`,'Išsaugoti',d=>api('task_status',{id,status,...d}))}
// Užsakymo uždarymas su užbaigimo pastaba.
function closeOrder(id){modal('Uždaryti užsakymą',textarea('Užbaigimo pastaba','note'),'Patvirtinti',d=>api('order_close',{id,...d}))}
// Naujos paskyros forma. Kliento pasirinkimas įjungiamas tik pasirinkus vaidmenį „Klientas“.
function newUser(){modal('Sukurti naudotojo paskyrą',`${input('Vardas ir pavardė','name','','text','required')}${input('Prisijungimo vardas','username','','text','required')}${select('Vaidmuo','role',Object.entries(roleName),'mechanikas')}${select('Klientas (tik kliento vaidmeniui)','client_id',S.clients.filter(c=>c.active).map(c=>[c.id,c.name]))}${input('Pradinis slaptažodis (bent 10 simbolių)','password','','password','minlength="10" required')}`,'Sukurti',d=>api('user_save',d));const f=document.querySelector('#modalForm');const toggle=()=>{f.elements.client_id.disabled=f.elements.role.value!=='klientas'};f.elements.role.onchange=toggle;toggle()}
// Paskyros išjungimo patvirtinimas.
function disableUser(id){modal('Išjungti paskyrą','<p>Naudotojas nebegalės prisijungti. Ankstesnių veiksmų istorija išliks.</p>','Išjungti',()=>api('user_disable',{id}))}
// GET užklausa serveriui (duomenų skaitymas).
async function getApi(action){const r=await fetch('/api/'+action),d=await r.json();if(!r.ok)throw new Error(d.error);return d}
// Šiandienos data formatu 2026-11-16.
const today=()=>new Date().toLocaleDateString('sv-SE');
// Ataskaitos (vadovui). Pakeitus datą duomenys užkraunami iš naujo.
function renderReports(c){
 // generation yra užklausos eilės numeris. Jei naudotojas greitai pakeičia filtrą kelis kartus,
 // rodomas tik paskutinės užklausos atsakymas, o pavėlavę seni atsakymai praleidžiami.
 let generation=0;
 c.innerHTML=card('Laikotarpio suvestinė',`<div class="grid2">${input('Nuo (imtinai)','from',today().slice(0,8)+'01','date')}${input('Iki (imtinai)','to',today(),'date')}</div><div id="report"></div>`);
 const draw=async()=>{const request=++generation;try{const query=new URLSearchParams({from:c.querySelector('[name=from]').value,to:c.querySelector('[name=to]').value}),r=await getApi('reports?'+query),t=r.totals;
 if(request!==generation||view!=='reports')return;
 c.querySelector('#report').innerHTML=`<div class="summary"><div>Sukurta užsakymų<strong>${t.orders}</strong></div><div>Uždaryta<strong>${t.closed_orders}</strong></div><div>Baigtų darbų trukmė<strong>${t.work_minutes} min</strong></div><div>Patvirtinta vertė<strong>${euro(t.confirmed_cents)}</strong></div><div>Sėkmingai sumokėta<strong>${euro(t.paid_cents)}</strong></div></div><p class="muted">Serveris filtruoja pagal atitinkamo įvykio datą: užsakymo sukūrimą / uždarymą, darbo baigimą, pirminės sąmatos eilutės patvirtinimą ir sėkmingo mokėjimo rezultatą. Patvirtinta vertė nėra pelnas; mokėjimų suvestinė nėra buhalterinė apskaita.</p>${table(['Data','Sukurta','Uždaryta','Trukmė, min','Patvirtinta vertė','Sėkmingi mokėjimai'],r.daily.map(d=>[E(d.date),d.orders,d.closed_orders,d.work_minutes,euro(d.confirmed_cents),euro(d.paid_cents)]))}`
 }catch(e){if(request===generation&&view==='reports')c.querySelector('#report').textContent=e.message}};draw();c.querySelectorAll('input').forEach(x=>x.onchange=draw);
}
// Pranešimų sąrašas. Vadovas dar mato siuntimo bandymus ir gali keisti imitacijos režimą.
async function renderNotifications(c){
 c.innerHTML='<p>Kraunama...</p>';
 try{const d=await getApi('notifications');if(view!=='notifications')return;
 c.innerHTML=card('Pranešimų perdavimas',`<p>Perduotas tiekėjui (imitacija) reiškia tik siuntimo užduoties priėmimą. Sistema nežino, ar klientas žinutę gavo arba perskaitė.</p>${S.user.role==='vadovas'?`<div class="grid2">${select('Imituojamo tiekėjo režimas','notificationMode',[['success','Sėkmingas perdavimas'],['failure','Tiekėjas nepasiekiamas'],['timeout','Laiko viršijimas']],d.mock_mode)}</div><p class="muted">Režimas taikomas būsimiems bandymams. Tikros žinutės nesiunčiamos.</p>`:''}${table(['Nr. / įvykis','Gavėjas','Kanalas','Sukurta','Būsena','Bandymų',''],d.notifications.map(n=>[`${n.id} · ${E(n.type)}${n.order_id?'<br>'+button('Užsakymas',`go('order',${n.order_id})`):''}`,E(n.recipient),E(n.channel),date(n.created_at),n.status==='Perduotas tiekėjui'?'Perduotas tiekėjui (imitacija)':badge(n.status),n.attempts,n.status==='Siuntimo klaida'?button('Kartoti siuntimą',`retryNotification(${n.id},${n.attempts})`):'']))}`);
 if(S.user.role==='vadovas'){
  c.querySelector('[name=notificationMode]').onchange=e=>act('notification_mode',{mode:e.target.value});
  c.innerHTML+=card('Siuntimo bandymų istorija',table(['Pranešimas','Bandymas','Laikas','Rezultatas','Tiekėjo ID','Klaidos kodas'],d.attempts.map(a=>[a.notification_id,a.attempt_no,date(a.attempted_at),E(a.result),E(a.provider_id),E(a.error_code)])));
  // Pridėjus istorijos kortelę HTML sukuriamas iš naujo, todėl režimo pasirinkimo
  // įvykį reikia priskirti dar kartą.
  c.querySelector('[name=notificationMode]').onchange=e=>act('notification_mode',{mode:e.target.value});
 }
 }catch(e){c.textContent=e.message}
}
// Nepavykusio pranešimo siuntimo kartojimas.
function retryNotification(id,attempt_no){modal('Pakartoti nepavykusį siuntimą','<p>Bus pridėtas naujas bandymas tam pačiam pranešimui. Užsakymo duomenys nesikeis.</p>','Kartoti (imitacija)',()=>api('notification_retry',{id,attempt_no}))}
// Paskyros keitimo forma (vadovui).
function editUser(id){const u=S.users.find(x=>x.id===id);modal('Keisti paskyrą',`${input('Vardas ir pavardė','name',u.name,'text','required')}${input('Prisijungimo vardas','username',u.username,'text','required')}${select('Vaidmuo','role',Object.entries(roleName).filter(([r])=>u.id===S.user.id?r===u.role:(u.role==='klientas'?r==='klientas':r!=='klientas')),u.role)}${input('Naujas slaptažodis (neprivalomas)','password','','password','minlength="10" autocomplete="new-password"')}<p>Kliento paskyros ryšys išlieka. Pakeitus slaptažodį ankstesnės šios paskyros sesijos panaikinamos.</p>`,'Išsaugoti',d=>api('user_update',{...d,id}))}
// Veiksmų žurnalas (vadovui) su filtrais. Rodoma po 100 įrašų,
// mygtukais „Ankstesni“ ir „Kiti“ galima pereiti prie kitų.
function renderAudit(c){
 let offset=0,generation=0;
 c.innerHTML=card('Žurnalo filtrai',`<div class="grid2">${input('Nuo','from',today().slice(0,8)+'01','date')}${input('Iki','to',today(),'date')}${input('Objekto tipas (neprivalomas)','entity')}${select('Rezultatas','result',[['','Visi'],['Atlikta','Atlikta'],['Atmesta','Atmesta'],['Klaida','Klaida']],'')}${select('Naudotojas','user_id',[['','Visi'],...S.users.map(u=>[u.id,u.name])],'')}${select('Veikėjai','external_only',[['','Visi'],['1','Tik išoriniai / techniniai']],'')}</div><div id="auditResults"></div>`);
 const draw=async()=>{const request=++generation;try{const query=new URLSearchParams(Object.fromEntries([...c.querySelectorAll('input,select')].map(x=>[x.name,x.value])));query.set('offset',offset);query.set('limit',100);const d=await getApi('audit?'+query);
 if(request!==generation||view!=='audit')return;
 c.querySelector('#auditResults').innerHTML=`<p>Iš viso įrašų: ${d.total}. Rodoma nuo ${d.total?offset+1:0}.</p>${table(['Kada','Kas','Objektas','Veiksmas','Rezultatas'],d.audit.map(a=>[date(a.happened_at),E(a.name||a.external_actor),E(a.entity)+' #'+a.entity_id,E(a.action),E(a.result)]))}<div class="actions"><button id="auditPrev" ${offset===0?'disabled':''}>Ankstesni</button><button id="auditNext" ${offset+100>=d.total?'disabled':''}>Kiti</button></div>`;
 c.querySelector('#auditPrev').onclick=()=>{offset=Math.max(0,offset-100);draw()};c.querySelector('#auditNext').onclick=()=>{offset+=100;draw()};
 }catch(e){if(request===generation&&view==='audit')c.querySelector('#auditResults').textContent=e.message}};
 c.querySelectorAll('input,select').forEach(x=>x.onchange=()=>{offset=0;draw()});draw();
}


// Toliau eina kliento savitarnos dalis.

// Kliento užsakymų lentelė.
function clientOrders(list){return table(['Užsakymas','Automobilis','Būsena','Rida','Kreipimosi priežastis',''],list.map(o=>[`U-${String(o.id).padStart(4,'0')}`,E(o.plate),badge(o.status),`${o.mileage} km`,E(o.problem),button('Atidaryti',`go('order',${o.id})`)]))}
// Kliento vizitų lentelė.
function clientVisits(list){return table(['Laikas','Automobilis','Vieta','Būsena','Veiksmai'],list.map(a=>[`${date(a.start_at)} – ${E(a.end_at.slice(11))}`,E(a.plate),a.bay,badge(a.status),a.status==='Patvirtintas'?`${button('Keisti',`editAppointment(${a.id})`)} ${button('Atšaukti',`visitState(${a.id},'Atšauktas')`)}`:'']))}
// Kliento puslapis: meniu ir pasirinkta skiltis.
function renderClient(){
 const nav=[['overview','Pradžia'],['contacts','Mano kontaktai'],['cars','Mano automobiliai'],['appointments','Mano vizitai'],['orders','Mano užsakymai']];
 if(view!=='order'&&!nav.some(n=>n[0]===view))view='overview';
 document.querySelector('#app').innerHTML=`<div class="layout"><aside class="sidebar"><div class="brand">AUTOSERVISAS<span>Kliento savitarna</span></div><nav class="nav">${nav.map(([id,label])=>button(label,`go('${id}')`,view===id||(view==='order'&&id==='orders')?'active':'')).join('')}</nav><div class="profile">${E(S.client.name)}<br>Klientas<br>${button('Atsijungti','logout()')}</div></aside><main class="main"><header class="top"><h1>${view==='order'?'Mano užsakymas':nav.find(n=>n[0]===view)[1]}</h1></header><div id="content"></div></main></div>`;
 const c=document.querySelector('#content');
 if(view==='overview')c.innerHTML=card('Sveiki, '+E(S.client.name),`<p>Čia galite tvarkyti savo automobilius ir vizitus bei peržiūrėti užsakymų būseną.</p>${button('Registruoti vizitą','editAppointment()','primary')}`)+card('Jūsų patvirtinti vizitai',clientVisits(S.appointments.filter(a=>a.status==='Patvirtintas')))+card('Jūsų užsakymų eiga',clientOrders(S.orders.filter(o=>!['Uždarytas','Atšauktas'].includes(o.status))));
 if(view==='order')renderOrder(c);
 if(view==='contacts')c.innerHTML=card('Kontaktiniai duomenys',`<p>${E(S.client.name)}<br>${E(S.client.phone)}<br>${E(S.client.email)}</p>${button('Keisti kontaktus',`editClient(${S.client.id})`,'primary')}`);
 if(view==='cars')c.innerHTML=card('Mano automobiliai',`${button('Pridėti automobilį','editCar()','primary')}${table(['Numeris','Markė ir modelis','Metai',''],S.cars.map(v=>[E(v.plate),E(v.make+' '+v.model),v.year,button('Keisti',`editCar(${v.id})`)]))}`);
 if(view==='appointments')c.innerHTML=card('Mano vizitai',`${button('Registruoti vizitą','editAppointment()','primary')}${clientVisits(S.appointments)}`);
 if(view==='orders')c.innerHTML=card('Mano užsakymai',clientOrders(S.orders));
}
// Vizito registravimo forma klientui. Klientas pasirenka dieną ir trukmę,
// o serveris pasiūlo laisvus laikus.
function clientAppointment(id){
 if(!S.cars.length){toast('Pirmiausia pridėkite savo automobilį.',true);return}
 const v=S.appointments.find(a=>a.id===id)||{},day=v.start_at?.slice(0,10)||new Date(Date.now()+86400000).toLocaleDateString('sv-SE');
 const minutes=v.start_at?(new Date(v.end_at)-new Date(v.start_at))/60000:60;
 // Iš serverio gauti laisvi laikai.
 let slots=[];
 modal(id?'Keisti vizitą':'Registruoti vizitą',`${select('Mano automobilis','car_id',S.cars.map(v=>[v.id,v.plate+' · '+v.make+' '+v.model]),v.car_id)}<div class="grid2">${input('Data','date',day,'date','required')}${input('Vizito trukmė, min','minutes',minutes,'number','min="1" max="600" required')}</div><button type="button" id="loadSlots">Rodyti laisvus laikus</button><p class="muted">Laikas nurodomas Lietuvos laiku. Praėję laikai nesiūlomi. Pradžios laikai siūlomi kas 30 minučių; išsaugant laikas ir užimtumas tikrinami dar kartą.</p><label>Laisvas laikas<select name="slot" required><option value="">Pasirinkite datą ir įkelkite laikus</option></select></label>${textarea('Kreipimosi priežastis','problem',v.problem||'')}`,'Išsaugoti vizitą',async d=>{
   const slot=slots[Number(d.slot)];
   if(d.slot===''||!slot)throw new Error('Pasirinkite laisvą laiką.');
   await api('appointment_save',{id,car_id:d.car_id,problem:d.problem,...slot});
 });
 const f=document.querySelector('#modalForm'),choice=f.querySelector('[name=slot]');
 let generation=0;
 // Pakeitus automobilį, datą ar trukmę seni laisvi laikai nebetinka, todėl sąrašą išvalome.
 function invalidate(){generation++;slots=[];choice.innerHTML='<option value="">Įkelkite laisvus laikus</option>'}
 ['car_id','date','minutes'].forEach(name=>f.elements[name].addEventListener('input',invalidate));
 // Laisvų laikų užkrovimas iš serverio.
 f.querySelector('#loadSlots').onclick=async()=>{
   const request=++generation;
   const params=new URLSearchParams({car_id:f.elements.car_id.value,date:f.elements.date.value,minutes:f.elements.minutes.value,...(id?{id}:{})});
   try{
     const response=await fetch('/api/free_slots?'+params),data=await response.json();
     if(request!==generation)return;
     if(!response.ok)throw new Error(data.error);
     slots=data.slots;
     choice.innerHTML='<option value="">'+(slots.length?'Pasirinkite laiką':'Laisvų laikų nėra')+'</option>'+slots.map((s,i)=>`<option value="${i}">${E(s.start_at.slice(11))}–${E(s.end_at.slice(11))} · ${s.bay} darbo vieta</option>`).join('');
     document.querySelector('#formError').textContent='';
   }catch(e){invalidate();document.querySelector('#formError').textContent=e.message}
 };
 // Atidarius formą laikus užkrauname iš karto.
 f.querySelector('#loadSlots').click();
}
// Puslapio pradžia: bandome gauti duomenis. Jei serveris neveikia, parodome pranešimą.
refresh().catch(()=>{document.querySelector('#app').innerHTML='<main class="login card"><h1>Nepavyko prisijungti prie serverio</h1><p>Patikrinkite, ar serveris veikia, ir atnaujinkite puslapį.</p></main>'});
