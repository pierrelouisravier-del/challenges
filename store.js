/* Couche de données : Firebase quand config.js est rempli, sinon mode démo local.
   Une écriture est prise en compte tout de suite sur le téléphone, puis envoyée dès que le réseau le permet. */
(function(){
"use strict";
/* Un évaluateur n'a que son code : l'identifiant du compte en est déduit. */
function clean(c){return String(c).toUpperCase().replace(/[^A-Z0-9]/g,"")}
async function mailOf(code){
  var h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("challenges:"+clean(code)));
  return"eval-"+Array.from(new Uint8Array(h)).slice(0,12).map(function(x){return x.toString(16).padStart(2,"0")}).join("")+"@example.com";
}
/* 8 signes sans 0/O ni 1/I/L, faciles à dicter */
function newCode(){
  var A="ABCDEFGHJKMNPQRSTUVWXYZ23456789",o="",b=new Uint8Array(1);
  while(o.length<8){crypto.getRandomValues(b);if(b[0]<248)o+=A[b[0]%31]}
  return o.slice(0,4)+"-"+o.slice(4);
}
var cfg=window.PANIER_CONFIG||{},q=new URLSearchParams(location.search);
var local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),emu=local&&q.has("emu");
if(emu)cfg={apiKey:"demo",projectId:"demo-panier",appId:"demo",authDomain:"localhost"};

function fbStore(){
  var L=window.LIB,app=L.initializeApp(cfg,window.APP);
  function mkAuth(a){var x=L.initializeAuth(a,{persistence:[L.indexedDBLocalPersistence,L.browserLocalPersistence]});if(emu)L.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x}
  var auth=mkAuth(app),db=L.initializeFirestore(app,{localCache:L.persistentLocalCache({tabManager:L.persistentMultipleTabManager()})});
  if(emu)L.connectFirestoreEmulator(db,"127.0.0.1",8080);
  var onErr=function(){},tok=0,wait=false,leaving=false;
  function watch(){var t=++tok;wait=true;
    L.waitForPendingWrites(db).then(function(){if(t===tok)wait=false},function(){})}
  function send(p){p.catch(function(e){onErr(e)});watch()}
  return{
    demo:false,
    onError:function(e){onErr=e},
    onAuth:function(cb){L.onAuthStateChanged(auth,function(u){
      if(leaving)return; /* la page va se recharger */
      var r=u?(/^eval-[0-9a-f]{24}@example\.com$/.test(u.email)?"eval":"org"):null;
      if(r)watch();cb(r,u&&u.uid)})},
    login:async function(role,code,mail){return role==="org"?L.signInWithEmailAndPassword(auth,mail,code):L.signInWithEmailAndPassword(auth,await mailOf(code),clean(code))},
    /* On efface la copie locale : le téléphone d'un évaluateur ne garde pas la liste des enfants. */
    logout:async function(){
      
      leaving=true;
      try{await L.signOut(auth)}catch(e){leaving=false;throw e}
      try{await L.terminate(db);await L.clearIndexedDbPersistence(db)}catch(e){}
      location.reload();
    },
    /* crée le compte dans une connexion à part : l'organisateur reste connecté */
    addEval:async function(name){
      var a2=L.initializeApp(cfg,"ajout"+Date.now()),code=newCode();
      try{var au=mkAuth(a2),c=await L.createUserWithEmailAndPassword(au,await mailOf(code),clean(code)),id=c.user.uid;await L.signOut(au)}
      finally{await L.deleteApp(a2)}
      send(L.setDoc(L.doc(db,"evaluateurs/"+id),{name:name,code:code,ts:Date.now()}));return id;
    },
    changeCode:async function(old,neu){
      var a2=L.initializeApp(cfg,"code"+Date.now());
      try{var au=mkAuth(a2),c=await L.signInWithEmailAndPassword(au,auth.currentUser.email,old);await L.updatePassword(c.user,neu);await L.signOut(au)}
      finally{await L.deleteApp(a2)}
    },
    newId:function(){return L.doc(L.collection(db,"children")).id},
    pending:function(){return wait},
    /* renvoie la promesse du serveur : acceptée, ou refusée si quelqu'un a déjà écrit */
    put:function(path,data){var p=L.setDoc(L.doc(db,path),data);watch();return p},
    set:function(path,data){send(L.setDoc(L.doc(db,path),data))},
    merge:function(path,data){send(L.setDoc(L.doc(db,path),data,{merge:true}))},
    del:function(path){send(L.deleteDoc(L.doc(db,path)))},
    /* cb(donnees, serveur) : serveur=false quand la réponse vient de la mémoire du téléphone */
    onDoc:function(path,cb,err){return L.onSnapshot(L.doc(db,path),{includeMetadataChanges:true},function(s){cb(s.exists()?s.data():null,!s.metadata.fromCache)},err)},
    onCol:function(name,cb,err){return L.onSnapshot(L.collection(db,name),{includeMetadataChanges:true},function(s){var o={};s.forEach(function(d){o[d.id]=d.data()});cb(o,!s.metadata.fromCache)},err)}
  };
}

function demoStore(){
  var K="po_demo",data={},subs=[],cbA=function(){};
  function load(){try{data=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){data={}}}
  function fire(){subs.forEach(function(f){f()})}
  function save(){try{localStorage.setItem(K,JSON.stringify(data))}catch(e){}setTimeout(fire,0)}
  function sub(f){subs.push(f);setTimeout(f,0);return function(){subs=subs.filter(function(x){return x!==f})}}
  function cp(x){return JSON.parse(JSON.stringify(x))}
  load();addEventListener("storage",function(e){if(e.key===K){load();fire()}});
  return{
    demo:true,onError:function(){},pending:function(){return false},
    onAuth:function(cb){cbA=cb;var r=null;try{r=localStorage.getItem("po_demo_role_"+window.APP)}catch(e){}setTimeout(function(){cb(r)},0)},
    login:async function(role){localStorage.setItem("po_demo_role_"+window.APP,role);cbA(role)},
    addEval:async function(name){var id="demo"+Math.random().toString(36).slice(2,10);data["evaluateurs/"+id]={name:name,code:newCode(),ts:Date.now()};save();return id},
    logout:async function(){localStorage.removeItem("po_demo_role_"+window.APP);cbA(null)},
    changeCode:async function(){throw new Error("Pas de codes en mode démo.")},
    newId:function(){return Math.random().toString(36).slice(2,12)+Date.now().toString(36)},
    put:async function(p,d){data[p]=cp(d);save()},
    set:function(p,d){data[p]=cp(d);save()},
    merge:function(p,d){data[p]=Object.assign({},data[p],cp(d));save()},
    del:function(p){delete data[p];save()},
    onDoc:function(p,cb){return sub(function(){cb(data[p]?cp(data[p]):null,true)})},
    onCol:function(n,cb){return sub(function(){var o={};Object.keys(data).forEach(function(k){if(k.indexOf(n+"/")===0)o[k.slice(n.length+1)]=cp(data[k])});cb(o,true)})}
  };
}
window.STORE=cfg.apiKey?fbStore():demoStore();
})();
