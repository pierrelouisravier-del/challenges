/* Couche de données : Firebase quand config.js est rempli, sinon mode démo local.
   Une écriture est prise en compte tout de suite sur le téléphone, puis envoyée dès que le réseau le permet. */
(function(){
"use strict";
var MAIL={org:"organisateur@example.com",eval:"evaluateur@example.com"};
var cfg=window.PANIER_CONFIG||{},q=new URLSearchParams(location.search);
var local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),emu=local&&q.has("emu");
if(emu)cfg={apiKey:"demo",projectId:"demo-panier",appId:"demo",authDomain:"localhost"};

function fbStore(){
  var L=window.LIB,app=L.initializeApp(cfg,window.APP);
  function mkAuth(a){var x=L.initializeAuth(a,{persistence:[L.indexedDBLocalPersistence,L.browserLocalPersistence]});if(emu)L.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x}
  var auth=mkAuth(app),db=L.initializeFirestore(app,{localCache:L.persistentLocalCache({tabManager:L.persistentMultipleTabManager()})});
  if(emu)L.connectFirestoreEmulator(db,"127.0.0.1",8080);
  var onErr=function(){},tok=0,wait=false;
  function watch(){var t=++tok;wait=true;
    L.waitForPendingWrites(db).then(function(){if(t===tok)wait=false},function(){})}
  function send(p){p.catch(function(e){onErr(e)});watch()}
  return{
    demo:false,
    onError:function(e){onErr=e},
    onAuth:function(cb){L.onAuthStateChanged(auth,function(u){
      var r=u?(u.email===MAIL.org?"org":u.email===MAIL.eval?"eval":null):null;
      if(r)watch();cb(r)})},
    login:function(role,code){return L.signInWithEmailAndPassword(auth,MAIL[role],code)},
    /* On efface la copie locale : le téléphone d'un évaluateur ne garde pas la liste des enfants. */
    logout:async function(){
      
      await L.signOut(auth);
      try{await L.terminate(db);await L.clearIndexedDbPersistence(db)}catch(e){}
      location.reload();
    },
    changeCode:async function(role,old,neu){
      var a2=L.initializeApp(cfg,"code"+Date.now());
      try{var au=mkAuth(a2),c=await L.signInWithEmailAndPassword(au,MAIL[role],old);await L.updatePassword(c.user,neu);await L.signOut(au)}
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
