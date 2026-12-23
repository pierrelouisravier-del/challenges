/* Application téléphone des évaluateurs. Chaque écran a son adresse : le bouton retour du téléphone fonctionne. */
(function(){
"use strict";
var S=C.S,esc=C.esc,$=C.$,cur=null,st={sx:"F",mode:"g",q:""},lastHash=null;
function route(){return location.hash.replace(/^#\/?/,"").split("/").filter(Boolean).map(decodeURIComponent)}
function go(h,rep){if(rep)location.replace(h);else location.hash=h}
function top(t,btn){
  return'<header class="top"><img src="img/logo.png" alt="" width="42" height="36"><div><b>'+t+'</b><span id="net"></span></div>'+(btn||'<span></span>')+'</header>';
}
function tabs(on){
  return'<nav class="bar"><div class="tabs">'+[["noter","Noter"],["joueurs","Joueurs"],["classement","Classement"]].map(function(t){return'<a href="#/'+t[0]+'"'+(t[0]===on?' aria-current="page"':'')+'>'+t[1]+'</a>'}).join("")+'</div></nav>';
}
function show(html,cls){var a=$("app");a.className=cls||"";a.innerHTML=html;if(location.hash!==lastHash){lastHash=location.hash;scrollTo(0,0)}}

function draw(){
  var inv=C.readInvite();
  if(!S.auth)return;
  if(!S.role){leave();if(inv||!document.querySelector(".gate"))show(C.gate("Espace évaluateurs","eval"));return}
  if(!C.ready())return show(top("Challenges 12/48")+'<p class="wait-msg">Chargement de la liste. Si l\'écran reste ainsi, vérifiez le réseau.</p>');
  if(!S.ch){leave();return show(top("Bonjour "+esc(S.who),'<button data-act="logout">Quitter</button>')+
    '<div class="sec"><h2>Quel concours évaluez-vous ?</h2></div><div class="rows">'+Object.keys(C.NAME).map(function(c){return'<button class="r big" style="border-width:0 0 1px" data-act="ch" data-v="'+c+'"><span class="i">›</span><b>'+C.NAME[c]+'</b><span></span></button>'}).join("")+'</div>')}
  var r=route(),v=r[0]||"noter";
  if(v==="noter"&&r.length>=4)return vNoter(+r[1],r[2],r[3]);
  leave();
  if(v==="joueurs")return r[1]?vJoueur(r[1]):vJoueurs();
  if(v==="classement")return vClass();
  if(v==="noter"&&r[1]&&C.host().indexOf(+r[1])>=0)return vListe(+r[1],r[2]);
  vEpreuves();
}
function head(){return top(C.NAME[S.ch]+(C.phase()==="f"?", finales":""),'<button data-act="chx">Changer</button>')}
function vEpreuves(){
  var all=C.queues(C.phase()).reduce(function(a,q){return a.concat(q.list)},[]);
  var none=!all.length?'<p class="info">'+(S.got.kidsServer?"Aucun joueur à noter pour l'instant. L'organisateur doit d'abord les inscrire.":"La liste n'est pas encore arrivée sur ce téléphone. Vérifiez le réseau.")+'</p>':'';
  show(head()+'<div class="sec"><h2>Votre épreuve</h2>'+none+'</div><div class="rows">'+C.host().map(function(e){
    var n=C.doneIn(all,e,C.phase());
    return'<a class="r big" href="#/noter/'+e+'"><span class="i">'+(e+1)+'</span><span><b>'+esc(C.exName(e))+'</b><small>'+n+' notés sur '+all.length+'</small></span><span class="i">›</span></a>'}).join("")+'</div>'+tabs("noter"));
}
function nextIn(list,e,s,after){
  var i=after?list.findIndex(function(k){return k.id===after}):-1;
  return list.slice(i+1).concat(list.slice(0,Math.max(0,i))).filter(function(k){return!C.pas(k.id,e,s)&&!C.liveBy(C.pid(k.id,e,s))})[0]||null;
}
function vListe(e,g){
  var s=C.phase(),qs=C.queues(s),q=qs.filter(function(x){return x.id===g})[0]||qs[0];
  if(!q)return vEpreuves();
  var nx=nextIn(q.list,e,s);
  show(head()+'<div class="sec"><a class="back" href="#/noter">‹ Toutes les épreuves</a><h2>'+esc(C.exName(e))+'</h2><p class="mut">'+esc(C.ex()[e].hint)+'</p>'+
    '<div class="pick">'+qs.map(function(x){return'<a href="#/noter/'+e+'/'+x.id+'"'+(x===q?' aria-current="true"':'')+'><span>'+(s==="g"?"Gr. "+x.id:x.label)+'<small>'+C.doneIn(x.list,e,s)+'/'+x.list.length+'</small></span></a>'}).join("")+'</div></div>'+
    '<div class="rows">'+q.list.map(function(k,i){
      var id=C.pid(k.id,e,s),p=C.pas(k.id,e,s),l=C.liveBy(id),d=C.draft(id);
      return'<a class="r'+(p?" ok":nx&&nx.id===k.id?" nx":"")+'" href="#/noter/'+e+'/'+q.id+'/'+esc(k.id)+'"><span class="i">'+(i+1)+'</span><span><b>'+esc(C.name(k))+'</b><small>'+esc(k.club||"Sans club")+(p&&p.by?", noté par "+esc(p.by):"")+'</small></span>'+
        (d?'<span class="w">Saisie à terminer</span>':l?'<span class="w">'+esc(l)+' note</span>':p?'<span class="p">'+C.pts(p)+'</span>':'<span></span>')+'</a>'}).join("")+'</div>'+
    '<div class="bar">'+(nx?'<div class="go"><a href="#/noter/'+e+'/'+q.id+'/'+esc(nx.id)+'"><button class="main" tabindex="-1">Noter '+esc(C.name(nx))+'</button></a></div>':'<div class="go"><p class="info">'+q.label+' : tous les joueurs sont notés ou en cours.</p></div>')+'</div>');
}
/* ---- saisie ---- */
function leave(){if(cur){C.endLive(C.pid(cur.c,cur.e,cur.s));cur=null}}
function vNoter(e,g,id){
  var k=C.kid(id);
  if(!k||C.host().indexOf(e)<0){leave();return go("#/noter",true)}
  if(!cur||cur.c!==id||cur.e!==e){
    leave();var s=C.phase();cur=C.openDraft(id,e,s);
    if(C.liveBy(C.pid(id,e,s))){cur.wait=true}else C.setLive(cur);
  }
  var d=cur,pid=C.pid(id,e,d.s),by=C.liveBy(pid),q=C.queues(d.s).filter(function(x){return x.id===g})[0],list=q?q.list:[],back="#/noter/"+e+"/"+g;
  var pos=list.findIndex(function(x){return x.id===id})+1;
  var hd=top(esc(C.exName(e)),'<a href="'+back+'"><button tabindex="-1">Fermer</button></a>')+'<div class="sec"><div class="who"><h2>'+esc(C.name(k))+'</h2><p class="mut">'+esc(k.club||"Sans club")+(pos?', joueur '+pos+' sur '+list.length:'')+'</p></div>';
  if(d.wait&&by)return show(hd+'<p class="alert"><b>'+esc(by)+' note ce joueur en ce moment.</b><br>Choisissez un autre joueur pour ne pas faire doublon.</p><a href="'+back+'"><button class="main" style="width:100%;min-height:54px" tabindex="-1">Retour à la liste</button></a><button data-act="force" style="min-height:48px">Noter quand même</button></div>',"noter");
  if(d.wait){d.wait=false;var f=C.openDraft(id,e,d.s);Object.assign(d,f);C.setLive(d)}
  var nx=d.edit?null:nextIn(list,e,d.s,id);
  show(hd+(d.warn?'<p class="alert" role="alert">'+esc(d.warn)+'</p>':by?'<p class="alert">'+esc(by)+' a aussi ouvert ce joueur.</p>':d.edit&&!d.dirty?'<p class="info">Déjà noté. Vous pouvez corriger.</p>':'')+
    '<div class="sc"><div><span class="score num">'+C.total(d)+'</span> pts</div><button data-act="undo"'+(d.h.length?'':' disabled')+'>Annuler le dernier</button></div>'+C.pad(d)+
    (d.dirty?'<button data-act="zero" class="danger" style="min-height:44px">Remettre à zéro</button>':'')+'</div>'+
    '<div class="bar go"><button class="main" data-act="ok">'+(d.warn?"Remplacer la note":d.edit?"Enregistrer la correction":"Valider")+(nx&&!d.warn?'<br><span style="font-weight:400;font-size:15px">puis '+esc(C.name(nx))+'</span>':'')+'</button></div>',"noter");
}
function valider(){
  var d=cur,g=route()[2],r=C.save(d,d.force);
  if(r.clash){
    d.force=true;d.base=r.clash.v||"";d.warn=(r.clash.by||"Un autre évaluateur")+" a déjà noté ce joueur : "+C.pl(C.pts(r.clash),"pt")+". Fermez pour garder sa note, ou remplacez-la par la vôtre.";
    return C.sched();
  }
  C.toast(C.name(C.kid(d.c))+" : "+C.pl(C.pts(r.note),"pt"));
  var q=C.queues(d.s).filter(function(x){return x.id===g})[0],nx=d.edit||!q?null:nextIn(q.list,d.e,d.s,d.c);
  cur=null;go("#/noter/"+d.e+"/"+g+(nx?"/"+encodeURIComponent(nx.id):""),true);
}
/* ---- joueurs ---- */
function results(){
  var l=C.find(st.q);
  return l.length?l.map(function(k){var c=C.calc(k,"g");return'<a class="r" href="#/joueurs/'+esc(k.id)+'"><span class="i">'+k.grp+'</span><span><b>'+esc(C.name(k))+'</b><small>'+esc(k.club||"Sans club")+'</small></span><span class="p">'+c.tot+'</span></a>'}).join(""):'<p class="wait-msg">Aucun joueur trouvé.</p>';
}
function vJoueurs(){
  if($("q")&&lastHash===location.hash){$("res").innerHTML=results();return}
  show(head()+'<div class="sec"><label>Chercher un joueur ou un club<input id="q" type="search" autocomplete="off" value="'+esc(st.q)+'"></label></div><div class="rows" id="res">'+results()+'</div>'+tabs("joueurs"));
}
function vJoueur(id){
  var k=C.kid(id);if(!k)return go("#/joueurs",true);
  var g=C.calc(k,"g"),f=C.calc(k,"f"),fi=(C.cfg().fin[k.sex]||[]).indexOf(id)>=0,rk=C.rankOf(k);
  var cell=function(o,s,e){var p=C.pas(id,e,s);return'<td class="num">'+(o.v[e]==null?"":o.v[e])+(p&&p.by?'<small>'+esc(p.by)+'</small>':'')+'</td>'};
  show(head()+'<div class="sec"><a class="back" href="#/joueurs">‹ Tous les joueurs</a><div><h2>'+esc(C.name(k))+'</h2><p class="mut">'+esc(k.club||"Sans club")+', groupe '+k.grp+'</p></div>'+
    '<p>'+(rk?rk[0]+(rk[0]===1?"er":"e")+' sur '+rk[1]+' chez les '+(k.sex==="F"?"filles":"garçons"):'')+(C.dip(g.tot)?', diplôme '+C.dip(g.tot)+(g.done<4?' pour l\'instant':''):'')+'</p>'+
    '<table><tr><th>Épreuve</th><th>Groupes</th>'+(fi?'<th>Finale</th>':'')+'</tr>'+C.ex().map(function(x,e){return'<tr><td>'+esc(C.exName(e))+'</td>'+cell(g,"g",e)+(fi?cell(f,"f",e):'')+'</tr>'}).join("")+
    '<tr><td><b>Total</b></td><td><b>'+g.tot+'</b></td>'+(fi?'<td><b>'+f.tot+'</b></td>':'')+'</tr></table></div>'+tabs("joueurs"));
}
function vClass(){
  var rows=C.ranking(st.sx,st.mode),cut=st.mode==="g"?C.cfg().nfin:st.mode==="r"?C.cfg().nreg:0;
  var pk=function(a,l,c){return'<div class="pick">'+l.map(function(x){return'<button data-act="'+a+'" data-v="'+x[0]+'" aria-pressed="'+(x[0]===c)+'">'+x[1]+'</button>'}).join("")+'</div>'};
  show(head()+'<div class="sec">'+pk("mode",[["g","Groupes"],["f","Finale"],["r","Région"]],st.mode)+pk("sx",[["F","Filles"],["M","Garçons"]],st.sx)+
    '<p class="mut">'+(!rows.length?(st.mode==="g"?"Aucun joueur.":"Les finales ne sont pas encore lancées."):st.mode==="g"?"Fond vert : qualifiés pour la finale.":st.mode==="r"?"Moyenne groupes et finale. Fond vert : qualifiés pour la région.":"Points de la finale.")+'</p></div>'+
    '<div class="rows">'+rows.map(function(r,i){return'<a class="r'+(i<cut?" q":"")+'" href="#/joueurs/'+esc(r.k.id)+'"><span class="i">'+(i+1)+'</span><span><b>'+esc(r.name)+'</b><small>'+esc(r.k.club||"Sans club")+(r.done<4?", "+C.pl(r.done,"épreuve")+" sur 4":"")+'</small></span><span class="p">'+C.fmt(r.tot)+'</span></a>'}).join("")+'</div>'+tabs("classement"));
}
document.addEventListener("click",function(e){
  var b=e.target.closest("[data-act]");if(!b)return;var a=b.dataset.act,v=b.dataset.v;
  if(a==="ch"){C.setCh(v);go("#/noter");return C.sched()}
  if(a==="chx"){C.setCh("");go("#/");return C.sched()}
  if(a==="logout")return C.logout();
  if(a==="mode"||a==="sx"){st[a]=v;return C.sched()}
  if(!cur)return;
  if(a==="force"){cur.wait=false;C.setLive(cur);return C.sched()}
  if(a==="ok")return valider();
  if(C.tap(a,b,cur)){cur.force=false;C.sched()}
});
document.addEventListener("input",function(e){if(e.target.id==="q"){st.q=e.target.value;$("res").innerHTML=results()}});
addEventListener("hashchange",C.sched);
C.start("eval",draw);
})();
