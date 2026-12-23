/* Noyau commun aux deux applications : épreuves, calculs, classements, enregistrement des notes. */
(function(){
"use strict";
var DB=window.STORE;
/* ---- épreuves et barèmes ---- */
var EX={
 po:[
  {type:"count",pts:2,def:"Tir en course",hint:"45 s. 2 pts par tir en course réussi, puis 2 lancers francs."},
  {type:"lf",def:"Lancers francs (Turcinovic)",hint:"2 lancers francs à la fin de chaque épreuve."},
  {type:"zones",def:"Tir après dribble (zones)",hint:"45 s. Zone à 4, 3 ou 2 pts, tir après rebond 2 pts, puis 2 lancers francs."},
  {type:"count",pts:3,def:"Réception-tir",hint:"45 s. 3 pts par tir réussi, puis 2 lancers francs."}],
 cb:[
  {type:"map",def:"Dextérité et tir (Johannes)",hint:"45 s. 2 pts par panier. Marcher : 1 pt en moins et panier refusé.",
   map:{p:2,m:-1},btns:[["p","Panier réussi","+2"],["m","Marcher","−1"]]},
  {type:"map",def:"Dribble, passe et tir (Wembanyama)",hint:"45 s. Panier 2 pts, passe réussie 1 pt. Marcher : 1 pt en moins.",
   map:{p:2,pa:1,m:-1},btns:[["p","Panier réussi","+2"],["pa","Passe réussie","+1"],["m","Marcher","−1"]]},
  {type:"map",def:"Adresse (Gabby Williams)",hint:"45 s. 7 spots dans l'ordre. Panier à 1, 2 ou 3 pts selon le spot.",
   map:{s1:1,s2:2,s3:3},btns:[["s1","Spot à 1 pt","+1"],["s2","Spot à 2 pts","+2"],["s3","Spot à 3 pts","+3"]]},
  {type:"map",def:"Lancers francs (Coulibaly)",hint:"45 s. Séries de 2 lancers francs : 1 pt par réussite, 3 pts si les 2 sont marqués.",
   map:{l0:0,l1:1,l2:3},btns:[["l2","2 réussis sur 2","+3"],["l1","1 réussi sur 2","+1"],["l0","0 réussi sur 2","0"]]}]
};
var NAME={po:"Panier d'Or",cb:"Challenge Benjamin"},HOSTS={po:[0,2,3],cb:[0,1,2,3]};
var ZP={z4:4,z3a:3,z3b:3,z2:2,rb:2},GROUPS=["A","B","C","D"];
var DEF={tie:[0,1,2,3],tieSet:false,phase:"g",fin:{F:[],M:[]},nfin:6,nreg:3};
var S={auth:false,role:null,who:ls("po_who")||"",ch:"",cfg:{po:null,cb:null},kids:{},pas:{},con:{},live:{},conf:{},ev:{},got:{},net:navigator.onLine!==false,sub:[]};

/* ---- petits outils ---- */
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
function lj(k,d){try{return JSON.parse(ls(k))||d}catch(e){return d}}
function fmt(n){return String(Number((n||0).toFixed(1))).replace(".",",")}
function pl(n,s,p){return n+" "+(n>1?(p||s+"s"):s)}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
var DEV=ls("po_dev");if(!DEV){DEV=uid();ls("po_dev",DEV)}
var tt;function toast(m,bad){var t=$("toast");t.textContent=m;t.className=bad?"bad":"";t.hidden=false;clearTimeout(tt);tt=setTimeout(function(){t.hidden=true},bad?7000:2200)}

/* ---- lecture ---- */
function ex(){return EX[S.ch]} function host(){return HOSTS[S.ch]}
function cfg(){return Object.assign({},DEF,S.cfg[S.ch]||{})}
function cpath(){return S.ch==="cb"?"config/cb":"config/main"}
function phase(){return cfg().phase==="f"?"f":"g"}
function exName(i){var n=cfg().names;return(n&&n[i])||ex()[i].def}
function norm(id){var k=S.kids[id];return{id:id,first:k.first||"",last:k.last||"",club:k.club||"",sex:k.sex||"F",grp:k.grp||"A",ord:k.ord||0,ch:k.ch||"po"}}
function kid(id){return S.kids[id]?norm(id):null}
function name(k){return k.first+" "+String(k.last||"").toUpperCase()}
function kids(){return Object.keys(S.kids).map(norm).filter(function(k){return k.ch===S.ch})}
function pid(c,e,s){return c+"_"+e+"_"+s}
function pas(c,e,s){var p=S.pas[pid(c,e,s)];return p&&p.ok?p:null}
function pts(p){return p.t+(p.lt||0)}
function byOrder(a,b){return a.ord-b.ord||name(a).localeCompare(name(b))}
function finalists(sx){return(cfg().fin[sx]||[]).map(kid).filter(Boolean)}
/* files de passage : groupes A à D, puis filles et garçons en finale */
function queues(s){
  var q=s==="f"?[["F","Filles",finalists("F")],["M","Garçons",finalists("M")]]
    :GROUPS.map(function(g){return[g,"Groupe "+g,kids().filter(function(k){return k.grp===g}).sort(byOrder)]});
  return q.filter(function(x){return x[2].length}).map(function(x){return{id:x[0],label:x[1],list:x[2]}});
}
function doneIn(list,e,s){return list.filter(function(k){return pas(k.id,e,s)}).length}
function find(txt){
  var f=function(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()},w=f(txt).split(/\s+/).filter(Boolean);
  return kids().filter(function(k){var t=f(k.first+" "+k.last+" "+k.club);return w.every(function(x){return t.indexOf(x)>=0})}).sort(function(a,b){return name(a).localeCompare(name(b))});
}

/* ---- calculs ---- */
function score(e,h){
  var x=ex()[e],n=0;
  if(x.type==="count")return h.length*x.pts;
  h.forEach(function(k){n+=(x.type==="zones"?ZP[k]:x.map[k])||0});
  return Math.max(0,n);
}
function lfScore(l){var a=l.indexOf(0)>=0,b=l.indexOf(1)>=0;return(a?2:0)+(b?2:0)+(a&&b?1:0)}
function calc(k,s){
  var v=[null,null,null,null],tot=0,done=0,lf=0,n=0,H=host();
  H.forEach(function(e){var p=pas(k.id,e,s);if(p){v[e]=p.t;tot+=p.t;done++;lf+=p.lt||0;n++}});
  if(n&&S.ch==="po"){v[1]=lf;tot+=lf;if(n===H.length)done++}
  return{v:v,tot:tot,done:done};
}
function tieCmp(a,b){
  if(b.tot!==a.tot)return b.tot-a.tot;
  var t=cfg().tie;for(var i=0;i<t.length;i++){var d=(b.v[t[i]]||0)-(a.v[t[i]]||0);if(d)return d}
  return 0;
}
/* mode : g = groupes, f = finale, r = moyenne des deux */
function ranking(sx,mode){
  var list=mode==="g"?kids().filter(function(k){return k.sex===sx}):finalists(sx);
  return list.map(function(k){
    var g=calc(k,"g"),f=calc(k,"f"),o=mode==="f"?f:g,r={k:k,name:name(k),g:g,f:f,v:o.v,tot:o.tot,done:o.done};
    if(mode==="r"){r.v=g.v.map(function(x,i){return((x||0)+(f.v[i]||0))/2});r.tot=(g.tot+f.tot)/2;r.done=Math.min(g.done,f.done)}
    return r;
  }).sort(function(a,b){return tieCmp(a,b)||a.name.localeCompare(b.name)});
}
function rankOf(k){var r=ranking(k.sex,"g");for(var i=0;i<r.length;i++)if(r[i].k.id===k.id)return[i+1,r.length]}
function dip(t){return S.ch==="cb"?"":t>=45?"Or":t>=35?"Argent":t>=25?"Bronze":"Compliments"}
function finAlerts(){
  var n=cfg().nfin,out=[];
  [["F","Filles"],["M","Garçons"]].forEach(function(s){
    var rows=ranking(s[0],"g"),miss=rows.filter(function(x){return x.done<4}).length;
    if(miss)out.push(s[1]+" : "+(miss>1?miss+" joueurs n'ont pas toutes leurs notes.":"1 joueur n'a pas toutes ses notes."));
    if(rows.length>n&&tieCmp(rows[n-1],rows[n])===0)
      out.push(s[1]+" : égalité parfaite pour la dernière place en finale entre "+rows.filter(function(x){return tieCmp(x,rows[n])===0}).map(function(x){return x.name}).join(", ")+". L'ordre alphabétique décidera.");
  });
  return out;
}

/* ---- brouillons : une saisie commencée n'est jamais perdue ---- */
var DR="po_drafts";
function draft(id){return lj(DR,{})[id]||null}
function saveDraft(d){var o=lj(DR,{});o[pid(d.c,d.e,d.s)]=d;ls(DR,JSON.stringify(o))}
function dropDraft(id){var o=lj(DR,{});delete o[id];ls(DR,JSON.stringify(o))}
function openDraft(c,e,s){
  var p=pas(c,e,s);
  return draft(pid(c,e,s))||{c:c,e:e,s:s,h:p?p.h.slice():[],l:p?(p.l||[]).slice():[],base:p?p.v||"":"",edit:!!p};
}

/* ---- qui note qui ---- */
function liveBy(id){var l=S.live[id];return l&&l.dev!==DEV&&Date.now()-l.ts<180000?l.by:""}
var lastLive={};
function setLive(d){var id=pid(d.c,d.e,d.s);if(lastLive[id]&&Date.now()-lastLive[id]<60000)return;lastLive[id]=Date.now();DB.set("live/"+id,{c:d.c,e:d.e,s:d.s,by:S.who,dev:DEV,ts:Date.now()})}
function endLive(id){if(!lastLive[id])return;delete lastLive[id];if(S.live[id]&&S.live[id].dev===DEV)DB.del("live/"+id)}

/* ---- enregistrement des notes ----
   La boîte d'envoi garde chaque note jusqu'à la réponse du serveur. S'il refuse parce qu'une autre note
   existe déjà, la nôtre part dans "conflits" : rien n'est écrasé et rien n'est perdu. */
var OB="po_outbox";
function outbox(){return lj(OB,{})}
function obSet(v,x){var o=outbox();if(x)o[v]=x;else delete o[v];ls(OB,JSON.stringify(o));netState()}
function save(d,force){
  var id=pid(d.c,d.e,d.s),cur=pas(d.c,d.e,d.s);
  if(cur&&(cur.v||"")!==(d.base||"")&&!force)return{clash:cur};
  var n={c:d.c,e:d.e,s:d.s,h:d.h,l:d.l,t:score(d.e,d.h),lt:S.ch==="po"?lfScore(d.l):0,ok:true,by:S.who,dev:DEV,v:uid(),prev:cur?cur.v||"":"",ts:Date.now()};
  obSet(n.v,n);
  DB.put("passages/"+id,n).then(function(){obSet(n.v,null)},function(){toConflict(n)});
  dropDraft(id);endLive(id);
  return{note:n};
}
function toConflict(n){
  var k=kid(n.c),cur=pas(n.c,n.e,n.s);
  DB.put("conflits/"+pid(n.c,n.e,n.s)+"_"+n.v,n).then(function(){
    obSet(n.v,null);
    toast((k?name(k)+" : ":"")+(cur&&cur.by?cur.by+" avait déjà noté cette épreuve. ":"cette épreuve était déjà notée. ")+"Votre note est transmise à l'organisateur, qui choisira.",true);
  },function(){toast("Une note n'a pas pu être envoyée. Reconnectez-vous, elle est gardée sur cet appareil.",true)});
}
/* notes restées dans la boîte d'envoi après une fermeture de l'application */
var left=Object.keys(outbox());
function reconcile(){
  if(!left.length||DB.pending()||!S.got.pasServer)return;
  var o=outbox();left.forEach(function(v){var n=o[v];if(!n)return;var c=S.pas[pid(n.c,n.e,n.s)];if(c&&(c.v===v||c.prev===v))obSet(v,null);else toConflict(n)});left=[];
}
setInterval(reconcile,1500);
function netState(){
  var c=$("net");if(!c)return;var n=Object.keys(outbox()).length,t,k="";
  if(DB.demo)t="Mode démo";
  else if(n){t=pl(n,"note")+" à envoyer";k="wait"}
  else if(!S.net){t="Hors ligne";k="wait"}
  else t="Tout est enregistré";
  c.textContent=t;c.className=k;
}
addEventListener("online",function(){S.net=true;netState()});addEventListener("offline",function(){S.net=false;netState()});

/* ---- actions organisateur ---- */
function delKid(id){
  Object.keys(S.pas).forEach(function(p){if(S.pas[p].c===id)DB.del("passages/"+p)});
  Object.keys(S.conf).forEach(function(p){if(S.conf[p].c===id)DB.del("conflits/"+p)});
  Object.keys(S.live).forEach(function(p){if(S.live[p].c===id)DB.del("live/"+p)});
  if(S.con[id])DB.del("contacts/"+id);
  DB.del("children/"+id);
}
function csv(){
  var H=["Prénom","Nom","Club","Sexe","Groupe"].concat(ex().map(function(e,i){return exName(i)}),["Total groupes"],S.ch==="po"?["Diplôme"]:[],["Total finale","Moyenne"]);
  var L=kids().sort(function(a,b){return a.grp.localeCompare(b.grp)||byOrder(a,b)}).map(function(k){
    var g=calc(k,"g"),f=calc(k,"f"),fi=(cfg().fin[k.sex]||[]).indexOf(k.id)>=0;
    return[k.first,k.last,k.club,k.sex,k.grp].concat(g.v.map(function(x){return x==null?"":x}),[g.tot],S.ch==="po"?[dip(g.tot)+(g.done<4?" (en cours)":"")]:[],[fi?f.tot:"",fi?fmt((g.tot+f.tot)/2):""]);
  });
  var t="\ufeff"+[H].concat(L).map(function(r){return r.map(function(x){return'"'+String(x).replace(/"/g,'""')+'"'}).join(";")}).join("\n");
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv;charset=utf-8"}));
  a.download=(S.ch==="cb"?"challenge-benjamin":"panier-dor")+"-resultats.csv";document.body.appendChild(a);a.click();a.remove();
}

/* ---- pavé de saisie, le même sur téléphone et ordinateur ---- */
function pad(d){
  var x=ex()[d.e],c=function(k){return d.h.filter(function(y){return y===k}).length},b="";
  var key=function(k,l,v,cls){var n=c(k);return'<button class="key '+(cls||"")+'" data-act="add" data-k="'+k+'"><span class="kv">'+v+'</span><span class="kl">'+l+'</span><span class="kn">'+(n?"× "+n:"")+'</span></button>'};
  if(x.type==="count")b='<div class="keys">'+key("p","Panier réussi","+"+x.pts)+'</div>';
  else if(x.type==="zones")b='<div class="keys court">'+key("z4","Zone à 4","+4","z4")+key("z3a","Zone à 3, gauche","+3","z3")+key("z2","Zone à 2","+2","z2")+key("z3b","Zone à 3, droite","+3","z3")+key("rb","Tir après rebond","+2","rb")+'</div>';
  else b='<div class="keys">'+x.btns.map(function(y){return key(y[0],y[1],y[2],/^(m|l0)$/.test(y[0])?"neg":"")}).join("")+'</div>';
  if(S.ch==="po"){
    b+='<div class="lft">Lancers francs de fin de passage</div><div class="lfs">'+[0,1].map(function(i){var on=d.l.indexOf(i)>=0;return'<button data-act="lf" data-i="'+i+'" aria-pressed="'+on+'">'+(i?"2e":"1er")+" lancer<b>"+(on?"Réussi":"Raté")+'</b></button>'}).join("")+'</div>';
  }
  return b;
}
function total(d){return score(d.e,d.h)+(S.ch==="po"?lfScore(d.l):0)}
function tap(a,b,d){
  if(a==="add")d.h.push(b.dataset.k);
  else if(a==="undo")d.h.pop();
  else if(a==="lf"){var i=+b.dataset.i,ix=d.l.indexOf(i);if(ix>=0)d.l.splice(ix,1);else d.l.push(i)}
  else if(a==="zero"){d.h=[];d.l=[]}
  else return false;
  d.dirty=true;d.warn="";saveDraft(d);setLive(d);return true;
}

/* ---- démarrage et affichage ---- */
var raf=0,ptr=false,pend=false,draw=function(){};
function ready(){return S.got.me&&S.got.kids&&S.got.pas&&S.got.po&&S.got.cb}
function sched(){if(!raf)raf=requestAnimationFrame(function(){raf=0;var a=document.activeElement;
  /* on ne redessine pas sous un doigt posé ni pendant une frappe */
  if(ptr||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.closest("[data-hold]"))){pend=true;return}
  pend=false;draw();netState()})}
document.addEventListener("pointerdown",function(){ptr=true});
document.addEventListener("click",function(){ptr=false},true);
["pointerup","pointercancel"].forEach(function(n){document.addEventListener(n,function(){setTimeout(function(){ptr=false;if(pend)sched()},60)})});
document.addEventListener("focusout",function(){setTimeout(function(){if(pend)sched()},50)});
function setCh(c){S.ch=c;if(c)ls("po_ch_"+window.APP,c);else ls("po_ch_"+window.APP,null)}
function start(role,fn){
  draw=fn;S.ch=ls("po_ch_"+window.APP)||"";if(!EX[S.ch])S.ch="";
  DB.onError(function(e){toast("Modification refusée : "+((e&&e.message)||"erreur"),true)});
  DB.onAuth(function(r,uid){
    S.sub.forEach(function(f){f()});S.sub=[];S.auth=true;S.role=r===role?r:null;S.got={};S.kids={};S.pas={};S.con={};S.live={};S.conf={};S.ev={};S.cfg={po:null,cb:null};
    if(S.role){
      var err=function(e){toast("Connexion aux données impossible : "+((e&&e.message)||"erreur réseau"),true)};
      var col=function(n,k){S.sub.push(DB.onCol(n,function(v,srv){S[k]=v;S.got[k]=1;if(srv)S.got[k+"Server"]=1;sched()},err))};
      [["config/main","po"],["config/cb","cb"]].forEach(function(x){S.sub.push(DB.onDoc(x[0],function(v){S.cfg[x[1]]=v;S.got[x[1]]=1;sched()},err))});
      col("children","kids");col("passages","pas");col("live","live");
      if(!DB.demo){
        /* la fiche de l'évaluateur donne son prénom ; sans fiche, ou si l'organisateur la retire, l'accès se ferme */
        S.got.me=0;
        S.sub.push(DB.onDoc((role==="org"?"admins/":"evaluateurs/")+uid,function(v,srv){
          if(v){if(role==="eval")S.who=v.name;S.got.me=1;sched()}
          else if(srv){try{sessionStorage.setItem("po_msg",role==="org"?"Ce compte n'est pas déclaré organisateur dans Firebase (collection admins).":"Cet accès a été retiré. Demandez un nouveau code à l'organisateur.")}catch(e){}DB.logout()}
        },err));
      }else S.got.me=1;
      if(role==="org"){col("contacts","con");col("evaluateurs","ev");col("conflits","conf")}
    }
    sched();
  });
}
var invite="";
/* lien personnel : #code=XXXX-XXXX, retiré de l'adresse aussitôt lu */
function readInvite(){var m=/^#code=([\w-]+)$/.exec(location.hash);if(m){invite=m[1];history.replaceState(null,"","#/")}return!!m}
function gate(title,role){
  var org=role==="org",msg="";try{msg=sessionStorage.getItem("po_msg")||"";sessionStorage.removeItem("po_msg")}catch(e){}
  if(invite&&!DB.demo&&!org)setTimeout(function(){invite="";var f=document.querySelector("form.gate");if(f)f.requestSubmit()},0);
  return'<form class="gate" data-role="'+role+'"><img src="img/logo.png" alt="Comité de basket 12 48" width="200" height="171"><h1>'+title+'</h1>'+
    (org||DB.demo?'<label>Votre prénom<input id="g-who" maxlength="40" autocomplete="given-name" value="'+esc(S.who)+'"></label>':'')+
    (DB.demo?'<p class="info">Mode démo : aucun code demandé, les données restent sur cet appareil.</p>'
      :org?'<label>Adresse e-mail<input id="g-mail" type="email" autocomplete="username"></label><label>Mot de passe<input id="g-code" type="password" autocomplete="current-password"></label>'
      :'<label>Votre code personnel<input id="g-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" value="'+esc(invite)+'"></label>')+
    '<p class="err" id="g-err" role="alert"'+(msg?'':' hidden')+'>'+esc(msg)+'</p><button class="main">Entrer</button></form>';
}
document.addEventListener("submit",async function(e){
  var f=e.target;if(!f.classList.contains("gate"))return;e.preventDefault();
  var w=$("g-who"),who=w?w.value.trim():"",mail=$("g-mail")?$("g-mail").value.trim():"",code=$("g-code")?$("g-code").value.trim():"",er=function(m){$("g-err").textContent=m;$("g-err").hidden=false};
  if(w&&!who)return er("Indiquez votre prénom : il apparaît à côté de vos notes.");
  if($("g-mail")&&!mail)return er("Entrez votre adresse e-mail.");
  if(!DB.demo&&!code)return er($("g-mail")?"Entrez votre mot de passe.":"Entrez votre code.");
  if(w){S.who=who;ls("po_who",who)}
  var b=f.querySelector("button");b.disabled=true;
  try{await DB.login(f.dataset.role,code,mail)}
  catch(x){b.disabled=false;var k=(x&&x.code)||"";
    er(/network/.test(k)?"Pas de réseau. La première connexion a besoin d'Internet.":/too-many/.test(k)?"Trop d'essais. Patientez quelques minutes.":/credential|password|user-not-found/.test(k)?($("g-mail")?"Adresse ou mot de passe incorrect.":"Code incorrect."):/invalid-email/.test(k)?"Adresse e-mail incorrecte.":"Connexion impossible ("+(k||x)+").")}
});
async function logout(){
  if(!DB.demo&&(Object.keys(outbox()).length||DB.pending()))return toast("Des notes attendent encore le réseau. Reconnectez-vous à Internet avant de quitter.",true);
  Object.keys(lastLive).forEach(endLive);ls(DR,null);setCh("");await DB.logout();
}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
window.C={DB:DB,S:S,$:$,esc:esc,ls:ls,fmt:fmt,pl:pl,toast:toast,ex:ex,host:host,cfg:cfg,cpath:cpath,phase:phase,exName:exName,kid:kid,name:name,kids:kids,pid:pid,pas:pas,pts:pts,byOrder:byOrder,queues:queues,doneIn:doneIn,find:find,calc:calc,ranking:ranking,rankOf:rankOf,dip:dip,finAlerts:finAlerts,draft:draft,dropDraft:dropDraft,openDraft:openDraft,liveBy:liveBy,setLive:setLive,endLive:endLive,save:save,delKid:delKid,csv:csv,pad:pad,total:total,tap:tap,ready:ready,sched:sched,setCh:setCh,start:start,readInvite:readInvite,gate:gate,logout:logout,NAME:NAME,GROUPS:GROUPS,uid:uid};
})();
