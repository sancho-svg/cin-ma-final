(()=>{
const $=s=>document.querySelector(s);
const MODES={"":{band:"Documentaires gratuits, en français",ph:"Océan, Kafka, un sujet, une envie…",th:["Tout","Nature","Science","Histoire","Société","Portraits","Arts","Voyage","Gastronomie"],empty:"Aucun film en français, ni sous-titré en français, pour cette recherche.",max:80},
film:{band:"Films entiers, en français",ph:"Un titre, ou une envie : film calme, années 70…",th:["Tout","Polar","Science-fiction","Comédie","Drame","Thriller","Animation","Aventure","Fantastique","Horreur","Guerre","Western","Romance","Historique","Action","Musical"],empty:"Aucun film entier en français pour cette recherche.",max:80},
serie:{band:"Séries, en français",ph:"Une série, un personnage, une envie…",th:["Tout","Policier","Comédie","Science-fiction","Drame","Thriller","Animation","Fantastique","Horreur","Historique","Romance","Aventure","Médical"],empty:"Aucune série en français pour cette recherche.",max:180}};
const SEEDS=[[/calme|apais|contempl|po[ée]tique/,["Un homme qui dort","Le genou de Claire","La chambre verte","Conte d'automne"]],[/dr[ôo]le|com[ée]die|rire/,["Le dîner de cons","La chèvre","Les visiteurs","La grande vadrouille"]],[/triste|m[ée]lanc|[ée]mouv/,["Les parapluies de Cherbourg","Amour","La vie d'Adèle"]],[/peur|horreur/,["Les diaboliques","Les yeux sans visage","Martyrs"]],[/amour|romantique/,["Le fabuleux destin d'Amélie Poulain","La boum","Un homme et une femme"]],[/bataille|guerre/,["La grande illusion","Le vieux fusil","La bataille du rail","Capitaine Conan"]],[/historique/,["La reine Margot","La prise du pouvoir par Louis XIV","Cyrano de Bergerac"]],[/enfant|famille/,["Le petit prince","Kirikou et la sorcière","Les vacances du petit Nicolas"]],[/science.?fiction/,["La jetée","Alphaville","Le cinquième élément"]],[/polic|polar/,["Le samouraï","Quai des orfèvres","Le cercle rouge"]],[/aventure/,["Le salaire de la peur","Fanfan la tulipe","Les aventuriers"]],[/classique/,["Les enfants du paradis","Les quatre cents coups","La règle du jeu","Hiroshima mon amour","Les tontons flingueurs","Le corbeau"]],[/scandale|politi/,["L'exercice de l'État","Quai d'Orsay","L'ivresse du pouvoir","Section spéciale","Le promeneur du Champ-de-Mars","La raison d'État","Z film Costa-Gavras"]],[/nature|oc[ée]an|animaux/,["L'ours","Le règne animal","Mia et le lion blanc","Danse avec les loups","Belle et Sébastien"]]];
const SEEDS_S=[[/politi|scandale/,["Baron noir","Les hommes de l'ombre","Marseille","Le bureau des légendes"]],[/nature|animaux/,["Belle et Sébastien","L'ami des bêtes"]]];
const SUG=["océan","climat","Kafka","Ukraine","cuisine","mythes","Poutine"];
const DOCRX=/documentaire|documentary|reportage|\bdocu\b|magazine|investigation|grand format|les dessous|r[ée]v[ée]lations|\bjt\b|journal|d[ée]bat|entretien|cash investigation|compl[ée]ment d'enqu[êe]te|envoy[ée] sp[ée]cial|zone interdite|sept [àa] huit|c dans l'air|mediapart|thinkerview|public s[ée]nat|france 24|arte reportage|infrarouge|le monde en face|c'est pas sorcier|[ée]chapp[ée]es belles|des racines et des ailes|thalassa|blast|\blcp\b|cnews|bfm|cours|tutoriel|masterclass|webinaire|mooc|conf[ée]rence|le[çc]on/i;
const SERRX=/\bs(?:[ée]rie|aison|eason)\b|[ée]pisodes?\b|feuilleton|int[ée]grale|\bs\d{1,2}\s?e\d{1,3}\b|\b\d{1,2}x\d{2}\b/i;
const TRAIL=/bande.?annonce|trailer|teaser|teasing|extrait|making.?of|avant.?premi[èe]re|sneak peek|clip officiel|preview|\bspot\b|promo|трейлер/i;
const NONLATIN=/[\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF]/;
const FRRX=/\b(vf|vff|vfi|vostfr|vost|stfr|truefrench)\b|sous.?titr|version fran[çc]aise|fran[çc]ais/i;
const FRSRC=/arte\.tv|onf\.ca|rts\.ch|france\.tv|tv5monde|cinematheque\.fr/;
const PLAYERS=[/^https?:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//,/^https:\/\/www\.dailymotion\.com\/embed\/video\//,/^https:\/\/archive\.org\/embed\//,/^https:\/\/player\.vimeo\.com\/video\//,/^https:\/\/[^/]+\/videos\/embed\//,/^https:\/\/odysee\.com\/\$\/embed\//,/^https:\/\/www\.arte\.tv\/embeds\//];
const safe=u=>u&&PLAYERS.some(p=>p.test(u));
const norm=s=>(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch{return""}};
function load(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const saved=load("cine-reglages");
let S=Object.assign({q:"",mode:"",theme:"",duree:"",tri:"",fav:false},saved&&saved.v===1?saved.d:{});
function save(){try{localStorage.setItem("cine-reglages",JSON.stringify({v:1,d:{q:S.q,mode:S.mode,theme:S.theme,duree:S.duree,tri:S.tri,fav:S.fav}}))}catch{}}
const favs=()=>load("cine-favoris-web")||[];
let ALL=[],shown=18,seq=0,timer;
function fromURL(){const p=new URLSearchParams(location.search);if([...p.keys()].length)S={q:p.get("q")||"",mode:p.get("mode")||"",theme:p.get("theme")||"",duree:p.get("duree")||"",tri:p.get("tri")||"",fav:p.get("fav")==="1"}}
function toURL(){const p=new URLSearchParams();if(S.q)p.set("q",S.q);if(S.mode)p.set("mode",S.mode);if(S.theme)p.set("theme",S.theme);if(S.duree)p.set("duree",S.duree);if(S.tri)p.set("tri",S.tri);if(S.fav)p.set("fav","1");const s=p.toString();history.replaceState(null,"",s?"?"+s:location.pathname)}
function lang(c){const t=c.title+" "+(c.desc||"");if(NONLATIN.test(c.title))return null;if(/vostfr|\bvost\b|stfr|sous.?titr/i.test(t))return"VOSTFR";if(c.lang==="fr"||FRRX.test(t)||FRSRC.test(c.url))return"VF";return null}
function keep(c,mode){if(TRAIL.test(c.title))return false;if(c.min>0&&c.min<3)return false;if(c.min>0&&c.min<=12&&/spot|promo/i.test(c.title))return false;
const L=lang(c);if(!L)return false;c.badge=L;const ser=SERRX.test(c.title),doc=DOCRX.test(c.title+" "+(c.desc||"").slice(0,200));
if(mode==="serie")return ser&&!/documentaire|reportage/i.test(c.title);
if(ser)return false;
if(mode==="film"){if(doc)return false;if(c.min>0&&c.min<8)return false;if(/film (complet|entier)|long.?m[ée]trage/i.test(c.title))return true;return c.min>=75}
return doc&&!(c.min>0&&c.min<5)}
const T=(u,ms=8000)=>{const a=new AbortController();setTimeout(()=>a.abort(),ms);return fetch(u,{signal:a.signal}).then(r=>r.json())};
function parseRT(r){r=[].concat(r||"")[0];if(!r)return 0;if(/:/.test(String(r))){const p=String(r).split(":").map(Number);return Math.round(p.length===3?p[0]*60+p[1]+p[2]/60:p[0]+p[1]/60)||0}const n=parseFloat(r);return Math.round(n>600?n/60:n)||0}
async function srcIA(q){const x=`(${q.replace(/["()]/g,"")}) AND mediatype:movies AND language:(French OR fre OR fra OR fr)`;
const j=await T(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(x)}&fl[]=identifier&fl[]=title&fl[]=description&fl[]=year&fl[]=runtime&fl[]=creator&rows=60&output=json`);
return j.response.docs.map(d=>({id:"ia:"+d.identifier,title:[].concat(d.title)[0],desc:String([].concat(d.description||"")[0]).replace(/<[^>]+>/g,"").slice(0,500),year:d.year,min:parseRT(d.runtime),author:[].concat(d.creator||"")[0],thumb:`https://archive.org/services/img/${d.identifier}`,url:`https://archive.org/details/${d.identifier}`,embed:`https://archive.org/embed/${d.identifier}`,lang:"fr"}))}
async function srcDM(q){const j=await T(`https://api.dailymotion.com/videos?search=${encodeURIComponent(q)}&languages=fr&limit=60&fields=id,title,description,duration,thumbnail_360_url,created_time,owner.screenname,url`);
return j.list.map(d=>({id:"dm:"+d.id,title:d.title,desc:(d.description||"").replace(/<[^>]+>/g,"").slice(0,500),year:new Date(d.created_time*1000).getFullYear(),min:Math.round(d.duration/60),author:d["owner.screenname"],thumb:d.thumbnail_360_url,url:d.url,embed:`https://www.dailymotion.com/embed/video/${d.id}`,lang:"fr"}))}
async function srcPT(q){const j=await T(`https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}&languageOneOf=fr&count=50`);
return j.data.map(d=>({id:"pt:"+d.uuid,title:d.name,desc:(d.description||"").slice(0,500),year:new Date(d.publishedAt).getFullYear(),min:Math.round(d.duration/60),author:d.account&&d.account.displayName,thumb:d.thumbnailUrl,url:d.url,embed:d.embedUrl,lang:"fr"}))}
const SRCS=[srcIA,srcDM,srcPT];
function variants(q,m){const tab=m==="serie"?SEEDS_S:m==="film"?SEEDS:[];let hit=null;for(const [r,l] of tab)if(r.test(q.toLowerCase()))hit=(hit||[]).concat(l);
if(hit)return hit.flatMap(t=>[t+" VF",t+" VOSTFR"+(m==="film"?" film complet":"")]);
const sf=m==="film"?["film complet VF","long métrage VOSTFR","film entier français"]:m==="serie"?["épisode VF","saison VOSTFR","intégrale français"]:["documentaire","documentaire français","documentaire VOSTFR"];
return sf.map(s=>q+" "+s)}
async function collect(q,m,onPart,my){let got=[];const jobs=[];for(const v of variants(q,m))for(const s of SRCS)jobs.push(s(v).then(r=>{if(my!==seq)return;got=got.concat(r);onPart(got)}).catch(()=>{}));
await Promise.allSettled(jobs);return got}
function sn(c){const x=c.title.match(/s(\d{1,2})\s?e(\d{1,3})|saison\s*(\d+).*?[ée]pisode\s*(\d+)|(\d{1,2})x(\d{2})/i);if(!x)return 1e9;return +(x[1]||x[3]||x[5])*1000+ +(x[2]||x[4]||x[6])}
function process(arr,m){const seen=new Map();for(const c of arr){if(!c.title||!c.url)continue;c.host=host(c.url);c.min=c.min||0;if(!keep(c,m))continue;if(seen.has(c.id))continue;const nk=norm(c.title);const dup=[...seen.values()].find(x=>norm(x.title)===norm(c.title)&&x.min===c.min);if(dup){(dup.versions=dup.versions||[]).push(c);continue}seen.set(c.id,c)}
let out=[...seen.values()];const nq=norm(S.q);
const sc=c=>{let s=0;if(nq&&norm(c.title).includes(nq))s+=5;if(c.badge==="VF")s+=2;if(m==="film"&&c.min>=70)s+=2;if(m==="serie"&&c.min>=18&&c.min<=75)s+=2;if(m===""&&c.min>=20)s+=2;return s};
if(m==="serie"&&nq&&!SEEDS_S.some(x=>x[0].test(nq))){const w=nq.split(" ").filter(x=>x.length>2&&!/saison|episode|season|vf|vostfr/.test(x));out=out.filter(c=>w.every(x=>norm(c.title).includes(x)))}
const t=S.tri;if(t==="recent")out.sort((a,b)=>(b.year||0)-(a.year||0));else if(t==="court")out.sort((a,b)=>(a.min||1e9)-(b.min||1e9));else if(t==="long")out.sort((a,b)=>b.min-a.min);else if(t==="titre")out.sort((a,b)=>a.title.localeCompare(b.title,"fr"));else if(m==="serie")out.sort((a,b)=>sn(a)-sn(b)||sc(b)-sc(a));else out.sort((a,b)=>sc(b)-sc(a));
if(S.duree)out=out.filter(c=>!c.min||(S.duree==="court"?c.min<60:S.duree==="moyen"?c.min>=60&&c.min<=95:c.min>95));
return out.slice(0,MODES[m].max)}
const isFav=c=>favs().some(f=>f.id===c.id);
function toggleFav(c){let f=favs();f=isFav(c)?f.filter(x=>x.id!==c.id):[{...c,mode:S.mode},...f].slice(0,40);try{localStorage.setItem("cine-favoris-web",JSON.stringify(f))}catch{}}
function render(list,msg){if(S.fav)list=favs().filter(c=>(c.mode||"")===S.mode);ALL=list;
$("#res").innerHTML=list.slice(0,shown).map((c,i)=>`<article class="card"><button class="t" style="background-image:url('${esc(c.thumb||"")}')" data-i="${i}" aria-label="Ouvrir ${esc(c.title)}"></button><button class="heart" data-h="${i}" aria-label="Garder">${isFav(c)?"♥":"♡"}</button><div class="b"><h3>${esc(c.title)}</h3><small>${c.min?c.min+" min · ":""}${c.year?c.year+" · ":""}${esc(c.host)}</small> <span class="badge">${c.badge}</span></div></article>`).join("");
$("#more").hidden=list.length<=shown;
if(!list.length)$("#st").textContent=S.fav?"Aucun favori pour l'instant. Le cœur sur une carte les garde dans ce navigateur.":"Rien dans le ciné. "+MODES[S.mode].empty;else $("#st").textContent=msg||""}
async function panel(c){const d=$("#dlg");const player=c.video?`<video controls src="${esc(c.video)}"></video>`:safe(c.embed)?`<iframe src="${esc(c.embed)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${esc(c.title)}"></iframe>`:`<p>Pas de lecteur intégré. Ce programme se lit sur ${esc(c.host)}.</p>`;
const vers=[c,...(c.versions||[])];
d.innerHTML=`<h2>${esc(c.title)}</h2>${player}<p>${c.author?esc(c.author)+" · ":""}${c.year||""} ${c.min?"· "+c.min+" min":""} · ${esc(c.host)} <span class="badge">${c.badge}</span></p><p id="syn">${esc(c.desc||"")}</p>
${vers.length>1?"<p>Versions : "+vers.map(v=>`<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.host)} (${v.badge})</a>`).join(", ")+"</p>":""}
<p><button class="btn" id="kp">Garder</button> <a class="btn" target="_blank" rel="noopener" href="${esc(c.url)}">Ouvrir sur ${esc(c.host)}</a> <button id="cl">Fermer</button></p><h3>Dans le même esprit</h3><div class="grid">${ALL.filter(x=>x!==c).slice(0,3).map(x=>`<div class="card"><div class="b"><h3>${esc(x.title)}</h3></div></div>`).join("")}</div>`;
d.showModal();$("#cl").onclick=()=>d.close();$("#kp").onclick=()=>{toggleFav(c);render(ALL)};
try{const j=await T("https://fr.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(c.title.replace(/\s*\(.*\)|\bVF\b|\bVOSTFR\b|film complet/gi,"").trim()),5000);const ds=j.description||"";const ok=S.mode==="film"?/film/i.test(ds):S.mode==="serie"?/s[ée]rie/i.test(ds):/documentaire/i.test(ds);if(ok&&j.extract&&j.type==="standard")$("#syn").textContent=j.extract}catch{}}
function ext(){const q=encodeURIComponent(S.q||"");const add=S.mode==="film"?" -documentaire -reportage":S.mode==="serie"?" épisode saison VF OR VOSTFR":" documentaire";const qa=encodeURIComponent((S.q||"")+add);
const L=[["Google",`https://www.google.com/search?q=${qa}&hl=fr`],["YouTube",`https://www.youtube.com/results?search_query=${qa}&hl=fr`],["DuckDuckGo",`https://duckduckgo.com/?q=${qa}`],["Bing Vidéos",`https://www.bing.com/videos/search?q=${qa}`],["Internet Archive",`https://archive.org/search?query=${q}`],["WikiFlix","https://wikiflix.toolforge.org/"],["HENRI","https://www.cinematheque.fr/henri/"],["CinéLibre","https://cinelibre.fr/"],["JustWatch",`https://www.justwatch.com/fr/recherche?q=${q}`],["France.tv",`https://www.france.tv/recherche/?q=${q}`],["ARTE",`https://www.arte.tv/fr/search/?q=${q}`],["TF1+","https://www.tf1.fr/"],["M6+",`https://www.m6.fr/recherche?q=${q}`],["Molotov","https://www.molotov.tv/"],["Pluto TV","https://pluto.tv/"],["Plex",`https://watch.plex.tv/fr/search?q=${q}`],["Rakuten TV",`https://www.rakuten.tv/fr/search?q=${q}`],["TV5MONDE+","https://www.tv5mondeplus.com/"],["Samsung TV Plus","https://www.samsung.com/fr/tvs/smart-tv/samsung-tv-plus/"],["Dailymotion",`https://www.dailymotion.com/search/${q}`],["ONF","https://www.onf.ca/"]];
$("#ext").innerHTML="<h3>Chercher aussi sur le web</h3>"+L.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join("")}
async function run(scroll){const my=++seq;shown=18;save();toURL();ext();const m=S.mode;
if(S.fav){render([]);return}
if(!S.q||S.q.length<2){$("#st").textContent="";$("#res").innerHTML="";$("#more").hidden=true;return}
$("#st").textContent="Premiers résultats. La recherche continue.";
if(scroll)$("#res").scrollIntoView({behavior:"smooth"});
const part=g=>{if(my!==seq)return;const l=process(g,m);if(l.length)render(l,"Premiers résultats. La recherche continue.")};
const all=await Promise.race([collect(S.q,m,part,my),new Promise(r=>setTimeout(()=>r(null),45000))]);if(my!==seq)return;
const l=process(all||[],m);if(l.length)render(l,"");else if(!$("#res").children.length){render([]);$("#st").innerHTML=`Rien dans le ciné. ${esc(MODES[m].empty)} <a href="https://www.justwatch.com/fr/recherche?q=${encodeURIComponent(S.q)}" target="_blank" rel="noopener">JustWatch</a>`}else $("#st").textContent=""}
function ui(){const M=MODES[S.mode]||MODES[""];$("#band").textContent=M.band;$("#q").placeholder=M.ph;$("#q").value=S.q;
document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.m===S.mode));
$("#theme").innerHTML=M.th.map(t=>`<option value="${t==="Tout"?"":t}">${t==="Tout"?"Tous les genres":t}</option>`).join("");$("#theme").value=S.theme;$("#duree").value=S.duree;$("#tri").value=S.tri;$("#fav").checked=S.fav;
$("#sug").innerHTML=S.mode===""&&!S.q?"Suggestions : "+SUG.map(s=>`<button type="button" data-s="${s}">${s}</button>`).join(" "):""}
fromURL();ui();ext();
$("#tabs").onclick=e=>{const b=e.target.closest("button");if(!b)return;S.mode=b.dataset.m;S.theme="";ui();run(true)};
$("#q").oninput=e=>{S.q=e.target.value.trim();clearTimeout(timer);timer=setTimeout(()=>run(false),S.q.length>=2?120:0)};
$("#f").onsubmit=e=>{e.preventDefault();S.q=$("#q").value.trim();run(true)};
$("#x").onclick=()=>{S.q="";ui();run(false);$("#q").focus()};
$("#theme").onchange=e=>{S.theme=e.target.value;run(true)};$("#duree").onchange=e=>{S.duree=e.target.value;run(false)};$("#tri").onchange=e=>{S.tri=e.target.value;run(false)};$("#fav").onchange=e=>{S.fav=e.target.checked;run(false)};
$("#more").onclick=()=>{shown+=18;render(ALL)};
$("#sug").onclick=e=>{const s=e.target.dataset.s;if(s){S.q=s;ui();run(true)}};
$("#res").onclick=e=>{const t=e.target.closest("[data-i]"),h=e.target.closest("[data-h]");if(t)panel(ALL[+t.dataset.i]);if(h){toggleFav(ALL[+h.dataset.h]);render(ALL)}};
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$("#q").focus()}});
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
if(S.q||S.fav)run(false);
})();
