import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.APP_CONFIG || {};
const configured = cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("IDEK_SAVO");
const $ = id => document.getElementById(id);
let supabase, currentUser, cars = [], parts = [], locations = [];

if (!configured) {
  $("configScreen").classList.remove("hidden");
} else {
  supabase = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  init();
}

function busy(on){$("busy").classList.toggle("hidden",!on)}
function message(s, error=false){$("globalMessage").textContent=s;$("globalMessage").style.color=error?"#b93d3d":"#14845c"}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(n){return Number(n||0).toLocaleString("lt-LT",{style:"currency",currency:"EUR"})}
function showLogin(){ $("loginScreen").classList.remove("hidden"); $("appScreen").classList.add("hidden"); $("logoutBtn").classList.add("hidden");}
function showApp(){ $("loginScreen").classList.add("hidden"); $("appScreen").classList.remove("hidden"); $("logoutBtn").classList.remove("hidden"); $("userLabel").textContent=currentUser.email||""; }

async function init(){
  const {data:{session}}=await supabase.auth.getSession();
  if(session){currentUser=session.user;await enterApp()}else showLogin();
  supabase.auth.onAuthStateChange(async(_event,session)=>{if(session){currentUser=session.user;await enterApp()}else{currentUser=null;showLogin()}});
  $("loginForm").addEventListener("submit",login);
  $("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut()});
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.tab-panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")}));
  $("addCarBtn").onclick=openCarForm;$("addPartBtn").onclick=openPartForm;$("addLocationBtn").onclick=openLocationForm;
  $("closeModal").onclick=closeModal;$("modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
  $("partSearch").addEventListener("input",renderParts);$("partStatus").addEventListener("change",renderParts);
}
async function login(e){e.preventDefault();$("loginError").textContent="";busy(true);const {error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});busy(false);if(error)$("loginError").textContent="Prisijungti nepavyko: "+error.message}
async function enterApp(){showApp();await loadAll()}
async function loadAll(){busy(true);try{const [c,p,l]=await Promise.all([
  supabase.from("cars").select("*").order("created_at",{ascending:false}),
  supabase.from("parts").select("*").order("created_at",{ascending:false}),
  supabase.from("locations").select("*").order("code")
]);if(c.error)throw c.error;if(p.error)throw p.error;if(l.error)throw l.error;
cars=c.data||[];parts=p.data||[];locations=l.data||[];
await signPhotoUrls();renderAll();}catch(e){message("Nepavyko gauti duomenų: "+e.message,true)}finally{busy(false)}}
async function signPhotoUrls(){for(const p of parts){p.photoUrl=null;if(p.photo_path){const {data,error}=await supabase.storage.from("part-photos").createSignedUrl(p.photo_path,3600);if(!error)p.photoUrl=data.signedUrl}}}
function renderAll(){ $("statCars").textContent=cars.length;$("statParts").textContent=parts.length;$("statAvailable").textContent=parts.filter(p=>p.status==="available").length;$("statSold").textContent=parts.filter(p=>p.status==="sold").length;renderCars();renderParts();renderLocations()}
function carName(id){const c=cars.find(x=>x.id===id);return c?`${c.make} ${c.model} ${c.year||""}`:"—"}
function renderCars(){const el=$("carsList");el.innerHTML=cars.length?cars.map(c=>`<article class="item"><div class="photo-placeholder">🚗</div><div><h3>${escapeHtml(c.make)} ${escapeHtml(c.model)} ${escapeHtml(c.year||"")}</h3><p>${escapeHtml(c.engine||"Variklis nenurodytas")} · ${escapeHtml(c.vin||"VIN nenurodytas")}</p><p>Pirkimo kaina: ${money(c.purchase_price)}</p></div><div class="item-actions"><button class="mini delete" data-delete-car="${c.id}">Ištrinti</button></div></article>`).join(""):'<div class="empty">Automobilių dar nėra. Pridėk pirmą automobilį.</div>';el.querySelectorAll("[data-delete-car]").forEach(b=>b.onclick=()=>deleteCar(b.dataset.deleteCar))}
function renderParts(){const q=$("partSearch").value.toLowerCase(),f=$("partStatus").value;const arr=parts.filter(p=>{const s=[p.name,p.oem,carName(p.car_id),p.location_code].join(" ").toLowerCase();return s.includes(q)&&(f==="all"||p.status===f)});$("partsList").innerHTML=arr.length?arr.map(p=>`<article class="item">${p.photoUrl?`<img src="${p.photoUrl}" alt="${escapeHtml(p.name)}">`:'<div class="photo-placeholder">🔩</div>'}<div><h3>${escapeHtml(p.name)} <span class="badge ${p.status==="sold"?"sold":""}">${p.status==="sold"?"Parduota":"Sandėlyje"}</span></h3><p>${escapeHtml(carName(p.car_id))} · OEM: ${escapeHtml(p.oem||"—")}</p><p>${escapeHtml(p.condition||"Būklė nenurodyta")} · Vieta: <b>${escapeHtml(p.location_code||"—")}</b> · ${money(p.price)}</p></div><div class="item-actions">${p.status==="available"?`<button class="mini sell" data-sell="${p.id}">Parduoti</button>`:""}<button class="mini delete" data-delete-part="${p.id}">Trinti</button></div></article>`).join(""):'<div class="empty">Detalių nerasta.</div>'; $("partsList").querySelectorAll("[data-sell]").forEach(b=>b.onclick=()=>sellPart(b.dataset.sell));$("partsList").querySelectorAll("[data-delete-part]").forEach(b=>b.onclick=()=>deletePart(b.dataset.deletePart))}
function renderLocations(){const el=$("locationsList");el.innerHTML=locations.length?locations.map(l=>`<article class="item"><div class="photo-placeholder">📦</div><div><h3>${escapeHtml(l.code)}</h3><p>${escapeHtml(l.description||"Aprašymo nėra")}</p><p>Detalių sandėlyje: ${parts.filter(p=>p.location_code===l.code&&p.status==="available").length}</p></div><div class="item-actions"><button class="mini delete" data-delete-location="${l.id}">Ištrinti</button></div></article>`).join(""):'<div class="empty">Vietų dar nėra. Sukurk pirmą vietą, pvz. A-01-03.</div>';el.querySelectorAll("[data-delete-location]").forEach(b=>b.onclick=()=>deleteLocation(b.dataset.deleteLocation))}
function openModal(title,html){$("modalTitle").textContent=title;$("modalBody").innerHTML=html;$("modal").classList.remove("hidden")}
function closeModal(){$("modal").classList.add("hidden")}
function carOptions(){return cars.map(c=>`<option value="${c.id}">${escapeHtml(carName(c.id))}</option>`).join("")}
function locationOptions(){return '<option value="">Nenurodyta</option>'+locations.map(l=>`<option value="${escapeHtml(l.code)}">${escapeHtml(l.code)} – ${escapeHtml(l.description||"")}</option>`).join("")}
function openCarForm(){openModal("Pridėti automobilį",`<form id="carForm" class="form-grid">
<label>Markė<input name="make" required placeholder="BMW"></label><label>Modelis<input name="model" required placeholder="E46"></label>
<label>Metai<input name="year" type="number" min="1950" max="2099"></label><label>Variklis<input name="engine" placeholder="2.0 dyzelis"></label>
<label>VIN kodas<input name="vin"></label><label>Pirkimo kaina (€)<input name="purchase_price" type="number" min="0" step=".01"></label>
<label>Kuro tipas<select name="fuel"><option>Dyzelinas</option><option>Benzinas</option><option>Benzinas / dujos</option><option>Hibridas</option><option>Elektra</option><option>Kita</option></select></label>
<label>Pavarų dėžė<select name="transmission"><option>Mechaninė</option><option>Automatinė</option><option>Kita</option></select></label>
<label class="full">Pastabos<textarea name="notes" rows="2"></textarea></label>
<div class="full form-actions"><button type="button" class="btn" id="cancelForm">Atšaukti</button><button class="btn primary">Išsaugoti automobilį</button></div></form>`);
$("cancelForm").onclick=closeModal;$("carForm").onsubmit=saveCar}
async function saveCar(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.year=d.year?Number(d.year):null;d.purchase_price=d.purchase_price?Number(d.purchase_price):0;d.user_id=currentUser.id;await insertRow("cars",d)}
function openLocationForm(){openModal("Pridėti sandėlio vietą",`<form id="locForm" class="form-grid"><label>Vietos kodas<input name="code" required placeholder="A-01-03"></label><label>Aprašymas<input name="description" placeholder="A stelažas, 1 lentyna, 3 dėžė"></label><div class="full form-actions"><button type="button" class="btn" id="cancelForm">Atšaukti</button><button class="btn primary">Išsaugoti vietą</button></div></form>`);$("cancelForm").onclick=closeModal;$("locForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.user_id=currentUser.id;await insertRow("locations",d)}}
function openPartForm(){if(!cars.length){message("Pirmiausia užregistruok automobilį.",true);return}openModal("Pridėti detalę",`<form id="partForm" class="form-grid">
<label class="full">Detalės pavadinimas<input name="name" required placeholder="Generatorius"></label>
<label>OEM kodas<input name="oem" placeholder="1234567"></label><label>Automobilis<select name="car_id" required>${carOptions()}</select></label>
<label>Būklė<select name="condition"><option>Naudota, gera</option><option>Labai gera</option><option>Su defektu</option><option>Neišbandyta</option><option>Restauruota</option></select></label>
<label>Pardavimo kaina (€)<input name="price" type="number" min="0" step=".01"></label>
<label>Sandėlio vieta<select name="location_code">${locationOptions()}</select></label>
<label class="full">Detalės nuotrauka<input name="photo" type="file" accept="image/*" capture="environment"></label>
<label class="full">Pastabos<textarea name="notes" rows="2"></textarea></label>
<div class="full form-actions"><button type="button" class="btn" id="cancelForm">Atšaukti</button><button class="btn primary">Išsaugoti detalę</button></div></form>`);
$("cancelForm").onclick=closeModal;$("partForm").onsubmit=savePart}
async function uploadPhoto(file){if(!file)return null;if(!file.type.startsWith("image/"))throw new Error("Pasirink nuotraukos failą.");if(file.size>8*1024*1024)throw new Error("Nuotrauka per didelė. Maksimalus dydis – 8 MB.");const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");const path=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from("part-photos").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(error)throw error;return path}
async function savePart(e){e.preventDefault();busy(true);try{const f=e.target,d=Object.fromEntries(new FormData(f));const file=f.photo.files[0];const photo_path=await uploadPhoto(file);const row={name:d.name,oem:d.oem||null,car_id:d.car_id,condition:d.condition,price:Number(d.price||0),location_code:d.location_code||null,notes:d.notes||null,photo_path,status:"available",user_id:currentUser.id};const {error}=await supabase.from("parts").insert(row);if(error){if(photo_path)await supabase.storage.from("part-photos").remove([photo_path]);throw error}closeModal();message("Detalė sėkmingai išsaugota.");await loadAll()}catch(err){message("Nepavyko išsaugoti: "+err.message,true)}finally{busy(false)}}
async function insertRow(table,row){busy(true);try{const {error}=await supabase.from(table).insert(row);if(error)throw error;closeModal();message("Įrašas išsaugotas.");await loadAll()}catch(e){message("Klaida: "+e.message,true)}finally{busy(false)}}
async function sellPart(id){if(!confirm("Pažymėti detalę kaip parduotą?"))return;const {error}=await supabase.from("parts").update({status:"sold",sold_at:new Date().toISOString()}).eq("id",id);if(error)message(error.message,true);else{message("Detalė pažymėta kaip parduota.");await loadAll()}}
async function deletePart(id){if(!confirm("Tikrai ištrinti detalę?"))return;const p=parts.find(x=>x.id===id);const {error}=await supabase.from("parts").delete().eq("id",id);if(error){message(error.message,true);return}if(p?.photo_path)await supabase.storage.from("part-photos").remove([p.photo_path]);message("Detalė ištrinta.");await loadAll()}
async function deleteCar(id){if(parts.some(p=>p.car_id===id)){message("Negalima ištrinti automobilio, kuriam priskirtos detalės.",true);return}if(!confirm("Ištrinti automobilį?"))return;const {error}=await supabase.from("cars").delete().eq("id",id);if(error)message(error.message,true);else await loadAll()}
async function deleteLocation(id){const l=locations.find(x=>x.id===id);if(parts.some(p=>p.location_code===l?.code&&p.status==="available")){message("Šioje vietoje dar yra detalių. Pirmiausia jas perkelk.",true);return}if(!confirm("Ištrinti vietą?"))return;const {error}=await supabase.from("locations").delete().eq("id",id);if(error)message(error.message,true);else await loadAll()}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
