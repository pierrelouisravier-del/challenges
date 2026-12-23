/* Application ordinateur de l'organisateur. */
(function(){
"use strict";
var S=C.S,DB=C.DB,esc=C.esc,$=C.$,u={ask:"",mode:"g",grp:"",sex:"",isex:"F",igrp:"A",imp:"",hit:0},ed=null,frame=false;
function route(){return location.hash.replace(/^#\/?/,"").split("/").filter(Boolean)}
var TABS=[["suivi","Suivi"],["joueurs","Joueurs"],["classement","Classements"],["region","Région"],["evaluateurs","Évaluateurs"],["reglages","Réglages"]];
function link(id){return"#/joueurs/"+esc(id)}
function opt(v,t,c){return'<option value="'+esc(v)+'"'+(v===c?" selected":"")+'>'+esc(t)+'</option>'}
function nth(n){return n+(n===1?"er":"e")}
function hour(t){return new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}

function draw(){
  var a=$("app");if(!S.auth)return;
  if(!S.role){frame=false;if($("dlg").open)$("dlg").close();if(!document.querySelector(".gate"))a.innerHTML=C.gate("Espace organisateur","org");return}
  if(!C.ready()){frame=false;a.innerHTML='<p class="wait-msg">Chargement des données…</p>';return}
  if(!S.ch)C.setCh("cb");
  if(!frame){
    a.innerHTML='<header class="top"><img src="img/logo.png" alt="Comité de basket 12 48" width="52" height="44"><select id="ch" aria-label="Concours">'+Object.keys(C.NAME).map(function(c){return opt(c,C.NAME[c],S.ch)}).join("")+'</select>'+
      '<div class="find"><input id="find" type="search" placeholder="Chercher un joueur ou un club" aria-label="Chercher un joueur ou un club" autocomplete="off"><div id="hits" hidden></div></div>'+
      '<div class="stat"><div id="phase"></div><span id="net"></span></div><button data-act="logout">Quitter</button></header><nav class="nav" id="nav"></nav><main id="view" data-hold></main>';
    frame=true;
  }
  var r=route(),v=r[0]||"suivi";
  $("phase").textContent=C.phase()==="f"?"Finales en cours":"Phase de groupes";
  $("nav").innerHTML=TABS.map(function(t){return'<a href="#/'+t[0]+'"'+(t[0]===v?' aria-current="page"':'')+'>'+t[1]+'</a>'}).join("");
  var side=document.querySelector(".side"),sy=side?side.scrollTop:0;
  $("view").innerHTML=v==="joueurs"?vJoueurs(r[1]):v==="classement"?vClass():v==="region"?vRegion():v==="evaluateurs"?vEval(r[1]):v==="reglages"?vRegl():vSuivi();
  if((side=document.querySelector(".side")))side.scrollTop=sy;
  if(v==="evaluateurs"&&$("qr"))qr(S.ev[r[1]]);
}
/* ---- suivi ---- */
function clashes(){return Object.keys(S.conf).map(function(id){return Object.assign({id:id},S.conf[id])}).filter(function(n){var k=C.kid(n.c);return k&&k.ch===S.ch})}
function mine(o){return Object.keys(o).map(function(x){return o[x]}).filter(function(p){var k=C.kid(p.c);return k&&k.ch===S.ch})}
function vSuivi(){
  var s=C.phase(),qs=C.queues(s),all=qs.reduce(function(a,q){return a.concat(q.list)},[]),H=C.host(),tot=all.length*H.length,done=H.reduce(function(a,e){return a+C.doneIn(all,e,s)},0),n=C.cfg().nfin;
  if(!C.kids().length)return'<div class="form" style="max-width:560px"><h2>Aucun joueur inscrit</h2><p>Commencez par inscrire les joueurs. Les évaluateurs les verront aussitôt sur leur téléphone.</p><div class="line"><a href="#/joueurs"><button class="main" tabindex="-1">Inscrire des joueurs</button></a>'+(DB.demo?'<button data-act="demo">Remplir avec un exemple</button>':'')+'</div></div>';
  var cl=clashes(),h='<div class="cols"><div class="stack">';
  if(cl.length)h+='<section><h2>Notes en double à trancher</h2><p class="mut">Deux évaluateurs ont noté le même joueur. Choisissez la note à garder.</p>'+cl.map(function(x){
    var k=C.kid(x.c),p=C.pas(x.c,x.e,x.s);
    return'<div class="clash"><div><b>'+esc(C.name(k))+'</b><br><span class="mut">'+esc(C.exName(x.e))+(x.s==="f"?", finale":"")+'</span></div>'+
      (p?'<button data-act="keep" data-id="'+esc(x.id)+'">Garder '+C.pl(C.pts(p),"pt")+' ('+esc(p.by)+')</button>':'<button data-act="keep" data-id="'+esc(x.id)+'">Ignorer</button>')+'<button data-act="take" data-id="'+esc(x.id)+'">Prendre '+C.pl(C.pts(x),"pt")+' ('+esc(x.by)+')</button></div>'}).join("")+'</section>';
  h+='<section><div class="line between"><h2>'+done+' notes sur '+tot+(s==="f"?" en finale":"")+'</h2>'+(s==="g"?'<button class="main" data-act="ask" data-v="fin">Lancer les finales</button>':'<button data-act="ask" data-v="back">Revenir aux groupes</button>')+'</div>';
  if(u.ask==="fin"){var al=C.finAlerts();h+='<div class="alert form" style="margin-top:12px"><b>Les '+n+' premières filles et les '+n+' premiers garçons passent en finale. La liste sera figée.</b>'+al.map(function(x){return'<p>'+esc(x)+'</p>'}).join("")+'<div class="line"><button class="main" data-act="fin">'+(al.length?"Lancer quand même":"Confirmer")+'</button><button data-act="ask" data-v="">Annuler</button></div></div>'}
  if(u.ask==="back")h+='<div class="alert form" style="margin-top:12px"><b>Les évaluateurs noteront de nouveau la phase de groupes. Les notes de finale sont gardées.</b><div class="line"><button class="main" data-act="back">Confirmer</button><button data-act="ask" data-v="">Annuler</button></div></div>';
  h+='<table class="prog" style="margin-top:10px"><tr><th></th>'+H.map(function(e){return'<th class="n" style="white-space:normal">'+esc(C.exName(e))+'</th>'}).join("")+'</tr>'+qs.map(function(q){return'<tr><td>'+(s==="g"?'<a href="#/joueurs" data-act="tog" data-v="'+q.id+'"><b>'+q.label+'</b></a>':'<b>'+q.label+'</b>')+'</td>'+H.map(function(e){var d=C.doneIn(q.list,e,s);return'<td class="n'+(d===q.list.length?" full":"")+'">'+d+' / '+q.list.length+'</td>'}).join("")+'</tr>'}).join("")+'</table></section>';
  if(S.ch==="po"){var c={Or:0,Argent:0,Bronze:0,Compliments:0},ok=0;C.kids().forEach(function(k){var g=C.calc(k,"g");if(g.done===4){c[C.dip(g.tot)]++;ok++}});
    h+='<section><h2>Diplômes</h2><table class="prog"><tr><th class="n">Or, 45 pts et plus</th><th class="n">Argent, 35 à 44</th><th class="n">Bronze, 25 à 34</th><th class="n">Compliments, moins de 25</th></tr><tr>'+Object.keys(c).map(function(x){return'<td class="n">'+c[x]+'</td>'}).join("")+'</tr></table><p class="mut" style="margin-top:6px">'+C.pl(ok,"joueur")+' avec les 4 épreuves notées en phase de groupes.</p></section>'}
  var lv=mine(S.live).filter(function(l){return Date.now()-l.ts<180000}).sort(function(a,b){return b.ts-a.ts}),ls=mine(S.pas).sort(function(a,b){return b.ts-a.ts}).slice(0,12);
  var row=function(x,p){return'<li><span class="mut">'+hour(x.ts)+'</span><a href="'+link(x.c)+'"><b>'+esc(C.name(C.kid(x.c)))+'</b><small>'+esc(C.exName(x.e))+', '+esc(x.by)+'</small></a><b>'+(p?C.pts(x):"")+'</b></li>'};
  return h+'</div><aside class="stack"><section><h3>En train de noter</h3>'+(lv.length?'<ul class="feed">'+lv.map(function(x){return row(x)}).join("")+'</ul>':'<p class="mut">Personne pour le moment.</p>')+'</section><section><h3>Dernières notes</h3>'+(ls.length?'<ul class="feed">'+ls.map(function(x){return row(x,1)}).join("")+'</ul>':'<p class="mut">Aucune note reçue.</p>')+'</section></aside></div>';
}
/* ---- joueurs ---- */
function vJoueurs(id){
  var l=C.kids().filter(function(k){return(!u.grp||k.grp===u.grp)&&(!u.sex||k.sex===u.sex)}).sort(function(a,b){return a.grp.localeCompare(b.grp)||C.byOrder(a,b)}),k=id&&C.kid(id);
  if(k&&k.ch!==S.ch)k=null;
  return'<div class="cols"><section><div class="line between" style="margin-bottom:10px"><h2>'+C.pl(l.length,"joueur")+'</h2><div class="line"><select data-u="grp" aria-label="Groupe" style="width:auto">'+opt("","Tous les groupes",u.grp)+C.GROUPS.map(function(g){return opt(g,"Groupe "+g,u.grp)}).join("")+'</select><select data-u="sex" aria-label="Sexe" style="width:auto">'+opt("","Filles et garçons",u.sex)+opt("F","Filles",u.sex)+opt("M","Garçons",u.sex)+'</select><button data-act="csv">Exporter vers Excel</button>'+(k?'<a href="#/joueurs"><button class="main" tabindex="-1">Inscrire des joueurs</button></a>':'')+'</div></div>'+
    '<table><tr><th>Gr.</th><th class="n">N°</th><th>Joueur</th><th>Club</th><th>Sexe</th>'+C.ex().map(function(x,e){return'<th class="n" title="'+esc(C.exName(e))+'">Ép. '+(e+1)+'</th>'}).join("")+'<th class="n">Total</th></tr>'+
    l.map(function(x){var g=C.calc(x,"g");return'<tr data-go="'+link(x.id)+'"'+(k&&k.id===x.id?' class="on"':'')+'><td>'+x.grp+'</td><td class="n">'+x.ord+'</td><td><a href="'+link(x.id)+'"><b>'+esc(C.name(x))+'</b></a></td><td>'+esc(x.club)+'</td><td>'+x.sex+'</td>'+g.v.map(function(p){return'<td class="n">'+(p==null?"":p)+'</td>'}).join("")+'<td class="n"><b>'+(g.done?g.tot:"")+'</b></td></tr>'}).join("")+'</table></section><aside class="side">'+(k?fiche(k):inscrire())+'</aside></div>';
}
function inscrire(){
  return'<div class="stack"><form class="form" id="add"><h2>Inscrire un joueur</h2><div class="line"><label>Prénom<input name="first" required maxlength="60"></label><label>Nom<input name="last" required maxlength="60"></label></div><label>Club<input name="club" maxlength="80" list="clubs"></label><datalist id="clubs">'+C.kids().map(function(k){return k.club}).filter(function(c,i,a){return c&&a.indexOf(c)===i}).map(function(c){return'<option value="'+esc(c)+'">'}).join("")+'</datalist>'+
    sg()+'<button class="main">Inscrire</button></form>'+
    '<div class="form"><h2>Coller une liste Excel</h2><p class="mut">Colonnes : Prénom, Nom, Club. Vous pouvez ajouter Sexe (F ou M) et Groupe (A à D), sinon les choix ci-dessus s\'appliquent. L\'ordre de la liste devient l\'ordre de passage.</p><textarea id="imp" rows="7" aria-label="Liste à coller">'+esc(u.imp)+'</textarea><button data-act="import">Inscrire la liste</button></div></div>';
}
function sg(){return'<div class="line"><label>Sexe<select data-u="isex">'+opt("F","Fille",u.isex)+opt("M","Garçon",u.isex)+'</select></label><label>Groupe<select data-u="igrp">'+C.GROUPS.map(function(g){return opt(g,"Groupe "+g,u.igrp)}).join("")+'</select></label></div>'}
function fiche(k){
  var fi=(C.cfg().fin[k.sex]||[]).indexOf(k.id)>=0,g=C.calc(k,"g"),f=C.calc(k,"f"),rk=C.rankOf(k);
  var inp=function(fl,l,t){return'<label>'+l+'<input data-kid="'+esc(k.id)+'" data-f="'+fl+'" type="'+(t||"text")+'" value="'+esc(k[fl])+'"></label>'};
  var tb=function(s,o,t){return'<table><tr><th>'+t+'</th><th class="n">Points</th><th></th></tr>'+C.host().map(function(e){var p=C.pas(k.id,e,s);
    return'<tr><td>'+esc(C.exName(e))+(p?'<br><span class="mut">'+esc(p.by)+' à '+hour(p.ts)+'</span>':'')+'</td><td class="n"><b>'+(p?C.pts(p):"")+'</b></td><td class="n"><button data-act="edit" data-id="'+esc(k.id)+'" data-e="'+e+'" data-s="'+s+'">'+(p?"Corriger":"Noter")+'</button></td></tr>'}).join("")+'<tr><td><b>Total</b></td><td class="n"><b>'+o.tot+'</b></td><td></td></tr></table>'};
  return'<div class="stack"><div><h2>'+esc(C.name(k))+'</h2><p class="mut">'+nth(rk[0])+' sur '+rk[1]+' chez les '+(k.sex==="F"?"filles":"garçons")+(C.dip(g.tot)&&g.done?", diplôme "+C.dip(g.tot)+(g.done<4?" pour l'instant":""):"")+'</p></div>'+tb("g",g,"Phase de groupes")+(fi?tb("f",f,"Finale"):"")+
    '<div class="form"><h3>Inscription</h3><div class="line">'+inp("first","Prénom")+inp("last","Nom")+'</div>'+inp("club","Club")+'<div class="line"><label>Sexe<select data-kid="'+esc(k.id)+'" data-f="sex">'+opt("F","Fille",k.sex)+opt("M","Garçon",k.sex)+'</select></label><label>Groupe<select data-kid="'+esc(k.id)+'" data-f="grp">'+C.GROUPS.map(function(x){return opt(x,x,k.grp)}).join("")+'</select></label>'+inp("ord","Passage n°","number")+'</div>'+
    (u.ask===k.id?'<div class="alert form"><b>Supprimer '+esc(C.name(k))+' et toutes ses notes ?</b><div class="line"><button class="danger" data-act="del" data-id="'+esc(k.id)+'">Supprimer</button><button data-act="ask" data-v="">Annuler</button></div></div>':'<button class="danger" data-act="ask" data-v="'+esc(k.id)+'" style="justify-self:start">Supprimer ce joueur</button>')+'</div></div>';
}
/* ---- classements ---- */
function vClass(){
  var m=u.mode,cut=m==="g"?C.cfg().nfin:m==="r"?C.cfg().nreg:0;
  return'<div class="line between noprint" style="margin-bottom:18px"><div class="seg">'+[["g","Phase de groupes"],["f","Finale"],["r","Sélection régionale"]].map(function(x){return'<button data-act="mode" data-v="'+x[0]+'" aria-pressed="'+(x[0]===m)+'">'+x[1]+'</button>'}).join("")+'</div><div class="line"><button data-act="print">Imprimer</button><button data-act="csv">Exporter vers Excel</button></div></div>'+
    '<p class="mut" style="margin-bottom:14px">'+(m==="g"?"Fond vert : les "+cut+" premiers vont en finale.":m==="r"?"Moyenne groupes et finale. Fond vert : les "+cut+" premiers vont en région.":"Points de la finale uniquement.")+' En cas d\'égalité, l\'épreuve '+esc(C.exName(C.cfg().tie[0]))+' prime.</p><div class="two">'+[["F","Filles"],["M","Garçons"]].map(function(s){
    var rows=C.ranking(s[0],m);
    return'<section><h2>'+s[1]+'</h2>'+(rows.length?'<table><tr><th class="n"></th><th>Joueur</th>'+C.ex().map(function(x,e){return'<th class="n" title="'+esc(C.exName(e))+'">Ép. '+(e+1)+'</th>'}).join("")+'<th class="n">Total</th></tr>'+rows.map(function(r,i){return'<tr data-go="'+link(r.k.id)+'"'+(i<cut?' class="q"':'')+'><td class="n"><b>'+(i+1)+'</b></td><td><a href="'+link(r.k.id)+'"><b>'+esc(r.name)+'</b></a><br><span class="mut">'+esc(r.k.club)+(r.done<4?(r.k.club?", ":"")+C.pl(r.done,"épreuve")+" sur 4":"")+'</span></td>'+r.v.map(function(x){return'<td class="n">'+C.fmt(x)+'</td>'}).join("")+'<td class="n"><b>'+C.fmt(r.tot)+'</b></td></tr>'}).join("")+'</table>':'<p class="mut">'+(m==="g"?"Aucun joueur.":"Les finales ne sont pas encore lancées.")+'</p>')+'</section>'}).join("")+'</div>';
}
function vRegion(){
  var n=C.cfg().nreg;
  return'<h2>Qualifiés pour la région</h2><p class="mut" style="margin:4px 0 18px">Les '+n+' premiers de chaque classement. Les coordonnées s\'enregistrent toutes seules et restent invisibles pour les évaluateurs.</p><div class="two">'+[["F","Filles"],["M","Garçons"]].map(function(s){
    return'<section class="form"><h3>'+s[1]+'</h3>'+(C.ranking(s[0],"r").slice(0,n).map(function(r,i){var o=S.con[r.k.id]||{},f=function(k,l,t){return'<label>'+l+'<input type="'+t+'" data-con="'+esc(r.k.id)+'" data-f="'+k+'" value="'+esc(o[k])+'"></label>'};
      return'<div class="form" style="border-top:1px solid var(--line);padding:12px 0"><div><b>'+(i+1)+'. '+esc(r.name)+'</b> <span class="mut">'+esc(r.k.club)+'</span></div>'+f("par","Parent ou responsable","text")+'<div class="line">'+f("tel","Téléphone","tel")+f("mail","E-mail","email")+'</div></div>'}).join("")||'<p class="mut">Les finales ne sont pas encore lancées.</p>')+'</section>'}).join("")+'</div>';
}
function vRegl(){
  var c=C.cfg();
  return'<div class="two"><div class="stack"><section class="form"><h2>Épreuves</h2>'+C.ex().map(function(x,e){return'<label>Nom de l\'épreuve '+(e+1)+'<input data-name="'+e+'" value="'+esc(C.exName(e))+'"></label>'}).join("")+
    '<label>Épreuve qui prime en cas d\'égalité<select data-cfg="tie">'+C.ex().map(function(x,e){return opt(String(e),C.exName(e),String(c.tie[0]))}).join("")+'</select></label>'+(c.tieSet?'':'<p class="alert">Vérifiez dans le règlement quelle épreuve départage les égalités, puis choisissez-la ici.</p>')+
    '<div class="line"><label>Finalistes par classement<input type="number" min="1" max="30" data-cfg="nfin" value="'+c.nfin+'"></label><label>Qualifiés en région par classement<input type="number" min="1" max="30" data-cfg="nreg" value="'+c.nreg+'"></label></div></section></div>'+
    '<div class="stack">'+
    (DB.demo?'':'<form class="form" id="codes"><h2>Changer mon mot de passe</h2><p class="mut">Vous devrez vous reconnecter avec le nouveau mot de passe.</p><div class="line"><label>Mot de passe actuel<input name="old" type="password" autocomplete="off" required></label><label>Nouveau, 8 caractères minimum<input name="neu" type="password" autocomplete="off" minlength="8" required></label></div><button style="justify-self:start">Changer</button></form>')+
    '<section class="form"><h2>Après l\'événement</h2><p>Exportez les résultats, puis effacez les joueurs, leurs notes et les coordonnées des parents. L\'autre concours n\'est pas touché.</p>'+(u.ask==="wipe"?'<div class="alert form"><b>Effacer définitivement '+C.pl(C.kids().length,"joueur")+' du concours '+C.NAME[S.ch]+' ?</b><div class="line"><button class="danger" data-act="wipe">Tout effacer</button><button data-act="ask" data-v="">Annuler</button></div></div>':'<button class="danger" data-act="ask" data-v="wipe" style="justify-self:start">Effacer les données</button>')+'</section></div></div>';
}
function invit(v){return new URL("./",location.href.split("#")[0]).href+"#code="+v.code}
function vEval(id){
  var l=Object.keys(S.ev).sort(function(a,b){return S.ev[a].name.localeCompare(S.ev[b].name)}),s=S.ev[id];
  return'<div class="cols"><section><h2>'+(l.length?C.pl(l.length,"évaluateur"):"Aucun évaluateur")+'</h2><p class="mut" style="margin:4px 0 12px">Chaque évaluateur a son code personnel. Les accès valent pour les deux concours.</p>'+
    (l.length?'<table><tr><th>Prénom</th><th>Code</th><th></th></tr>'+l.map(function(i){var v=S.ev[i];return'<tr data-go="#/evaluateurs/'+esc(i)+'"'+(i===id?' class="on"':'')+'><td><a href="#/evaluateurs/'+esc(i)+'"><b>'+esc(v.name)+'</b></a></td><td class="code">'+esc(v.code)+'</td><td class="n"><button data-act="copy" data-id="'+esc(i)+'">Copier le lien</button></td></tr>'}).join("")+'</table>':'')+'</section>'+
    '<aside class="side"><div class="stack">'+(s?'<section class="form"><h2>'+esc(s.name)+'</h2><p>À scanner avec le téléphone de l\'évaluateur : il est connecté directement.</p><div id="qr"></div><p>Ou code à saisir : <b class="code">'+esc(s.code)+'</b></p><p id="qru" class="mut" style="overflow-wrap:anywhere"></p>'+
      (u.ask===id?'<div class="alert form"><b>Retirer l\'accès de '+esc(s.name)+' ?</b><p>Ses notes déjà enregistrées sont gardées.</p><div class="line"><button class="danger" data-act="delev" data-id="'+esc(id)+'">Retirer</button><button data-act="ask" data-v="">Annuler</button></div></div>':'<button class="danger" data-act="ask" data-v="'+esc(id)+'" style="justify-self:start">Retirer cet accès</button>')+'</section>':'')+
    '<form class="form" id="addev"><h2>Ajouter des évaluateurs</h2><label>Prénoms, un par ligne<textarea name="names" rows="5" required></textarea></label><button class="main">Créer les accès</button></form></div></aside></div>';
}
function qr(v){if(!v)return;var a=invit(v),k=window.LIB.qrcode(0,"M");k.addData(a);k.make();$("qr").innerHTML=k.createSvgTag({cellSize:5,margin:8,scalable:true});$("qru").textContent=a}

/* ---- fenêtre de correction ---- */
function dlg(){
  var d=ed,g=$("dlg");if(!d){if(g.open)g.close();return}
  var k=C.kid(d.c);if(!k){ed=null;return g.close()}
  g.innerHTML='<div class="form"><div class="line between"><div><h2>'+esc(C.name(k))+'</h2><p class="mut">'+esc(C.exName(d.e))+(d.s==="f"?", finale":"")+'</p></div><button data-act="x">Fermer</button></div>'+(d.warn?'<p class="alert">'+esc(d.warn)+'</p>':'')+
    '<div class="line between"><div><span class="score num">'+C.total(d)+'</span> pts</div><div class="line"><button data-act="undo"'+(d.h.length?'':' disabled')+'>Annuler le dernier</button><button data-act="zero">Remettre à zéro</button></div></div>'+C.pad(d)+
    '<div class="line between"><button class="main" data-act="ok" style="flex:1;min-height:48px">'+(d.warn?"Remplacer la note":"Enregistrer")+'</button>'+(C.pas(d.c,d.e,d.s)?'<button class="danger" data-act="rm" style="min-height:48px">Supprimer la note</button>':'')+'</div></div>';
  if(!g.open)g.showModal();
}
function closeEd(){if(ed){var id=C.pid(ed.c,ed.e,ed.s);C.dropDraft(id);C.endLive(id)}ed=null;dlg();C.sched()}

/* ---- inscriptions ---- */
function add(rows){
  var ord={},seen={},n=0,dup=0,key=function(a,b){return(a+"|"+b).toLowerCase()};
  C.kids().forEach(function(k){ord[k.grp]=Math.max(ord[k.grp]||0,k.ord);seen[key(k.first,k.last)]=1});
  rows.forEach(function(p){
    if(seen[key(p[0],p[1])]){dup++;return}seen[key(p[0],p[1])]=1;
    var s=/^[fm]$/i.test(p[3]||"")?p[3].toUpperCase():u.isex,g=/^[a-d]$/i.test(p[4]||"")?p[4].toUpperCase():u.igrp;
    ord[g]=(ord[g]||0)+1;n++;DB.set("children/"+DB.newId(),{first:p[0],last:p[1],club:p[2]||"",sex:s,grp:g,ord:ord[g],ch:S.ch});
  });
  C.toast(C.pl(n,"joueur inscrit","joueurs inscrits")+(dup?", "+C.pl(dup,"déjà présent","déjà présents"):""),!n);return n;
}
function parse(t){return t.split(/\r?\n/).map(function(l){return l.split(l.indexOf("\t")>=0?"\t":l.indexOf(";")>=0?";":",").map(function(x){return x.trim()})}).filter(function(p){return p[0]&&p[1]&&!/^pr[ée]nom$/i.test(p[0])})}

/* ---- événements ---- */
function hits(){
  var q=$("find").value.trim(),h=$("hits");if(!q){h.hidden=true;return}
  var l=C.find(q).slice(0,12);u.hit=Math.max(0,Math.min(u.hit,l.length-1));
  h.innerHTML=l.length?l.map(function(k,i){var g=C.calc(k,"g");return'<a href="'+link(k.id)+'"'+(i===u.hit?' class="on"':'')+'><span><b>'+esc(C.name(k))+'</b> '+esc(k.club)+'</span><span class="mut">Groupe '+k.grp+'</span><span class="n">'+(g.done?g.tot+" pts":"")+'</span></a>'}).join(""):'<p>Aucun joueur trouvé.</p>';h.hidden=false;
}
document.addEventListener("click",function(e){
  if($("hits")&&!e.target.closest("#find")){if(e.target.closest("#hits a"))$("find").value="";$("hits").hidden=true}
  var b=e.target.closest("[data-act]"),t=e.target.closest("tr[data-go]");
  if(!b){if(t&&!e.target.closest("a"))location.hash=t.dataset.go;return}
  var a=b.dataset.act,v=b.dataset.v,x=S.conf[b.dataset.id];
  if(ed){
    if(a==="x")return closeEd();
    if(a==="ok"){var r=C.save(ed,ed.force);if(r.clash){ed.force=true;ed.base=r.clash.v||"";ed.warn=(r.clash.by||"Un évaluateur")+" vient d'enregistrer "+C.pl(C.pts(r.clash),"pt")+" pour ce joueur.";return dlg()}C.toast("Note enregistrée");return closeEd()}
    if(a==="rm"){DB.del("passages/"+C.pid(ed.c,ed.e,ed.s));return closeEd()}
    if(C.tap(a,b,ed)){ed.force=false;dlg()}return;
  }
  if(a==="ask"){u.ask=v}
  else if(a==="mode")u.mode=v;
  else if(a==="tog")u.grp=v;
  else if(a==="csv")C.csv();
  else if(a==="print")print();
  else if(a==="logout")C.logout();
  else if(a==="edit"){C.dropDraft(C.pid(b.dataset.id,+b.dataset.e,b.dataset.s));ed=C.openDraft(b.dataset.id,+b.dataset.e,b.dataset.s);C.setLive(ed);return dlg()}
  else if(a==="fin"){var f={};["F","M"].forEach(function(s){f[s]=C.ranking(s,"g").slice(0,C.cfg().nfin).map(function(r){return r.k.id})});u.ask="";DB.merge(C.cpath(),{fin:f,phase:"f"})}
  else if(a==="back"){u.ask="";DB.merge(C.cpath(),{phase:"g"})}
  else if(a==="del"){u.ask="";C.delKid(b.dataset.id);location.hash="#/joueurs"}
  else if(a==="wipe"){u.ask="";C.kids().forEach(function(k){C.delKid(k.id)});DB.merge(C.cpath(),{phase:"g",fin:{F:[],M:[]}});C.toast("Données effacées")}
  else if(a==="delev"){u.ask="";DB.del("evaluateurs/"+b.dataset.id);location.hash="#/evaluateurs";C.toast("Accès retiré")}
  else if(a==="copy"){var t=invit(S.ev[b.dataset.id]);navigator.clipboard.writeText(t).then(function(){C.toast("Lien copié")},function(){C.toast("Copie impossible, recopiez le lien affiché.",true)})}
  else if(a==="keep"&&x)DB.del("conflits/"+b.dataset.id);
  else if(a==="take"&&x){var p=C.pas(x.c,x.e,x.s),n=Object.assign({},x,{v:C.uid(),prev:p?p.v||"":""});DB.set("passages/"+C.pid(x.c,x.e,x.s),n);DB.del("conflits/"+b.dataset.id)}
  else if(a==="import"){var rows=parse($("imp").value);if(!rows.length)return C.toast("Aucune ligne valide. Il faut au moins un prénom et un nom par ligne.",true);u.imp=$("imp").value="";add(rows)}
  else if(a==="demo")demo();
  C.sched();
});
document.addEventListener("submit",async function(e){
  var f=e.target;
  if(f.id==="add"){e.preventDefault();var g=function(n){return f.elements[n].value.trim()};if(!g("first")||!g("last"))return;if(add([[g("first"),g("last"),g("club")]])){f.elements.first.value=f.elements.last.value="";f.elements.first.focus()}}
  if(f.id==="addev"){e.preventDefault();
    var l=f.elements.names.value.split(/[\n,;]+/).map(function(x){return x.trim().slice(0,40)}).filter(Boolean),bt=f.querySelector("button"),last="",ok=0,bad=[];if(!l.length)return;
    bt.disabled=true;bt.textContent="Création en cours";
    for(var i=0;i<l.length;i++){try{last=await DB.addEval(l[i]);ok++}catch(x){
      bad=l.slice(i);var k=(x&&x.code)||"";
      C.toast(/admin-restricted|operation-not-allowed/.test(k)?"Firebase refuse la création de comptes. Dans Authentication, Paramètres, Actions des utilisateurs, cochez « Activer la création ».":/network/.test(k)?"Pas de réseau, réessayez.":/too-many|quota/.test(k)?"Trop de créations d'un coup. Réessayez dans une heure.":"Création impossible : "+(k||x),true);break}}
    f.elements.names.value=bad.join("\n");bt.disabled=false;bt.textContent="Créer les accès";document.activeElement.blur();
    if(ok){if(!bad.length)C.toast(C.pl(ok,"accès créé","accès créés"));location.hash="#/evaluateurs/"+last}C.sched()}
  if(f.id==="codes"){e.preventDefault();var b=f.querySelector("button"),E=f.elements;b.disabled=true;
    try{await DB.changeCode(E.old.value.trim(),E.neu.value.trim());f.reset();C.toast("Mot de passe changé")}
    catch(x){C.toast(/credential|wrong-password/.test((x&&x.code)||"")?"Le mot de passe actuel est incorrect.":"Changement impossible : "+((x&&x.message)||x),true)}
    b.disabled=false}
});
document.addEventListener("change",function(e){
  var t=e.target,d=t.dataset,o={};
  if(t.id==="ch"){C.setCh(t.value);u.ask="";u.grp=u.sex="";if(route()[1])location.hash="#/joueurs";t.blur()}
  else if(d.u){u[d.u]=t.value;if(d.u==="grp"||d.u==="sex")t.blur()}
  else if(d.kid&&S.kids[d.kid]){var v=t.value.trim();if((d.f==="first"||d.f==="last")&&!v){t.value=S.kids[d.kid][d.f];return}o[d.f]=d.f==="ord"?parseInt(v,10)||0:v;DB.merge("children/"+d.kid,o)}
  else if(d.con){o[d.f]=t.value.trim();DB.merge("contacts/"+d.con,o)}
  else if(d.name){var n=C.ex().map(function(x,i){return C.exName(i)});n[+d.name]=t.value.trim()||C.ex()[+d.name].def;DB.merge(C.cpath(),{names:n})}
  else if(d.cfg==="tie"){var f=+t.value;DB.merge(C.cpath(),{tie:[f].concat([0,1,2,3].filter(function(x){return x!==f})),tieSet:true})}
  else if(d.cfg){o[d.cfg]=Math.max(1,Math.min(30,parseInt(t.value,10)||1));DB.merge(C.cpath(),o)}
  C.sched();
});
document.addEventListener("input",function(e){if(e.target.id==="find"){u.hit=0;hits()}if(e.target.id==="imp")u.imp=e.target.value});
document.addEventListener("keydown",function(e){
  if(e.target.id==="find"){
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();u.hit+=e.key==="ArrowDown"?1:-1;hits()}
    if(e.key==="Enter"){var a=document.querySelector("#hits a.on");if(a&&!$("hits").hidden){location.hash=a.getAttribute("href");e.target.value="";$("hits").hidden=true;e.target.blur()}}
    if(e.key==="Escape"){$("hits").hidden=true;e.target.value=""}
  }else if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&$("find")&&!ed){e.preventDefault();$("find").focus()}
});
$("dlg").addEventListener("cancel",function(e){e.preventDefault();closeEd()});
addEventListener("hashchange",function(){u.ask="";if(document.activeElement&&document.activeElement.closest("#view"))document.activeElement.blur();scrollTo(0,0);C.sched()});
/* jeu d'essai, en mode démo seulement */
function demo(){
  var F="Léa Inès Jade Zoé Lina Nina Rose Alba Manon Sarah".split(" "),M="Léo Tom Hugo Noé Sacha Malo Enzo Jules Axel Nolan".split(" "),N="Martin Durand Petit Moreau Garcia Roux Fabre Vidal Blanc Costes".split(" "),K=["Club Nord","Club Sud","Club Est","Club Ouest"],o={A:0,B:0,C:0,D:0};
  F.concat(M).forEach(function(f,i){
    var id=DB.newId(),g="ABCD"[i%4];DB.set("children/"+id,{first:f,last:N[(i*3)%10],club:K[i%4],sex:i<10?"F":"M",grp:g,ord:++o[g],ch:S.ch});
    C.host().forEach(function(e,j){if((i+j)%5>2)return;var x=C.ex()[e],ks=x.type==="count"?["p"]:x.type==="zones"?["z4","z3a","z2","rb"]:x.btns.map(function(b){return b[0]}).filter(function(b){return b!=="m"}),h=[];for(var q=0;q<3+(i*7+j*3)%6;q++)h.push(ks[(q+i)%ks.length]);
      var d={c:id,e:e,s:"g",h:h,l:S.ch==="po"?[0]:[],base:""},t=x.type==="count"?h.length*x.pts:C.total(d)-(S.ch==="po"?2:0);
      DB.set("passages/"+C.pid(id,e,"g"),{c:id,e:e,s:"g",h:h,l:d.l,t:t,lt:S.ch==="po"?2:0,ok:true,by:["Julie","Marc","Sonia","Karim"][j],dev:"demo",v:C.uid(),prev:"",ts:Date.now()-(i*4+j)*60000})});
  });
}
C.start("org",draw);
})();
