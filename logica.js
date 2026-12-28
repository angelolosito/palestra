/* Regole di calcolo, senza interfaccia: si provano con "node test/logica.test.js". */
(function(g){
const D=g.D||require('./dati.js');
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const day=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const add=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((day(b)-day(a))/864e5);
const dow=s=>(day(s).getDay()+6)%7; // 0 = lunedì
const monday=s=>add(s,-dow(s));
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const byDate=(a,b)=>a.date<b.date?-1:a.date>b.date?1:0;
const blank=()=>({v:1,profile:null,targets:[],weights:[],measures:[],meals:[],water:{},favs:[],mensa:JSON.parse(JSON.stringify(D.M)),log:[],next:'A',active:null,exCfg:{},skips:[],deload:0,lastDeload:0,lastBackup:null,created:null});

function target(p){
 const bmr=10*p.kg+6.25*p.cm-5*p.age+(p.sex==='F'?-161:5),tdee=bmr*p.activity,def=p.goal<p.kg?p.rate*7700/7:0;
 const kcal=Math.round((tdee-def)/100)*100,protein_g=Math.round(p.goal*1.8/10)*10;
 const lose=p.kg-p.goal,weeks=lose>0?Math.ceil(lose/p.rate):0;let block=null;
 if(p.age<18)block='L’app calcola target solo per adulti. Per un minorenne serve un professionista.';
 else if(p.goal/Math.pow(p.cm/100,2)<18.5)block='Il peso obiettivo è sotto la fascia considerata sana. Scegline uno più alto o parlane con un medico.';
 else if(kcal<(p.sex==='F'?1200:1500))block='Il calcolo scende sotto la soglia di sicurezza. Scegli un ritmo più lento o parlane con un medico.';
 return{bmr:Math.round(bmr),tdee:Math.round(tdee),def:Math.round(def),kcal,protein_g,weeks,block};
}
const curTarget=(s,d)=>{const t=s.targets.filter(x=>x.date<=d);return t[t.length-1]||s.targets[0]||null};
const avg7=(w,d)=>mean(w.filter(x=>x.date<=d&&x.date>add(d,-7)).map(x=>x.kg));
const eaten=(s,d)=>s.meals.filter(m=>m.date===d&&(m.status==='eaten'||m.status==='modified'));
const sum=(a,k)=>a.reduce((t,m)=>t+(+m[k]||0),0);

/* ---- controllo dei progressi ----
 Confronta la media del peso di oggi con quella di 21 giorni prima. Propone al massimo 150 kcal per volta, mai da sola:
 decide la persona. Senza abbastanza pesate o pasti registrati non tocca niente. */
function check(s,d){
 const p=s.profile,t=curTarget(s,d);if(!p||!t)return null;
 const n=x=>s.weights.filter(w=>w.date<=x&&w.date>add(x,-7)).length,old=add(d,-21),since=diff(t.date,d),start=s.weights.length?s.weights[0].date:d;
 const days=[...Array(14)].map((_,i)=>add(d,-1-i)).map(x=>eaten(s,x)).filter(e=>e.length>=3&&sum(e,'kcal')>=1200),avgK=mean(days.map(e=>sum(e,'kcal')));
 const done=s.log.filter(l=>l.date>old&&l.date<=d).length,base={sedute:done,pesate:n(d),giorni:days.length,dal:old};
 const a=avg7(s.weights,d),b=avg7(s.weights,old),lose=p.goal<p.kg;
 // sicurezza: calo troppo veloce, si guarda già dopo 14 giorni
 const b14=avg7(s.weights,add(d,-14)),fast=n(d)>=3&&n(add(d,-14))>=3&&since>=14?(b14-a)/2:null;
 const floor=Math.max(p.sex==='F'?1200:1500,Math.ceil(target(p).bmr/50)*50),R=(tipo,titolo,testo,kcal)=>({...base,tipo,titolo,testo,kcal:kcal||null,perSett:b!=null&&a!=null?Math.round((b-a)/3*100)/100:null});
 if(fast!=null&&fast>Math.max(.75,a*.01))return R('veloce','Stai calando troppo in fretta',`Circa ${String(Math.round(fast*10)/10).replace('.',',')} kg a settimana. Così rischi di perdere muscolo: meglio mangiare un po’ di più.`,t.kcal+150);
 if(diff(start,d)<21||since<21||n(d)<4||n(old)<3){const m=Math.max(0,21-Math.min(since,diff(start,d)));return R('attesa','Sto raccogliendo dati',m>0?`Mancano circa ${m} giorni al primo controllo. Pesati almeno 4 mattine a settimana.`:'Servono almeno 4 pesate a settimana per capire l’andamento.')}
 const rate=(b-a)/3;
 if(lose&&a<=p.goal)return R('arrivo','Hai raggiunto il peso obiettivo','Ora si passa piano al mantenimento: un po’ di calorie in più, poi si ricontrolla.',t.kcal+150);
 if(!lose)return rate>.25?R('giu','Il peso sta scendendo','Il tuo obiettivo è mantenerlo.',t.kcal+150):rate<-.25&&t.kcal-150>=floor?R('su','Il peso sta salendo','Il tuo obiettivo è mantenerlo.',t.kcal-150):R('bene','Peso stabile','Non cambiare niente.');
 if(rate>=p.rate*.5)return R('bene','Stai andando bene','Il peso scende al ritmo giusto. Non cambiare niente.');
 const v=s.measures.filter(m=>m.vita),v1=v[v.length-1],v0=v.filter(m=>v1&&diff(m.date,v1.date)>=20).pop();
 if(v0&&diff(v1.date,d)<=28&&v0.vita-v1.vita>=1)return R('bene','Il peso è fermo, ma la vita cala',`${String(Math.round((v0.vita-v1.vita)*10)/10).replace('.',',')} cm in meno: può voler dire meno grasso e più muscolo. Non tagliare le calorie.`);
 if(days.length<9)return R('dati','Peso quasi fermo: prima registra i pasti',`Negli ultimi 14 giorni ne hai registrati bene ${days.length}. Senza quei dati non posso sapere se le calorie sono sbagliate. Arriva ad almeno 9.`);
 if(avgK>t.kcal+150)return R('pasti','Peso quasi fermo: mangi più del target',`In media ${Math.round(avgK/10)*10} kcal al giorno, contro ${t.kcal}. Prima torna al target: non serve abbassarlo.`);
 if(t.kcal-150<floor)return R('limite','Peso quasi fermo, ma sei già al minimo prudente','Non scendo oltre. Muoviti un po’ di più o parlane con un dietista.');
 return R('fermo','Peso quasi fermo da 3 settimane','Hai seguito il target e il peso non scende abbastanza: piccola correzione, tolta soprattutto dal pane.',t.kcal-150);
}

/* ---- allenamento ---- */
const plan=(s,l)=>(s.profile&&s.profile.legs?D.PG:D.P)[l];
const learning=s=>s.log.length<6;
const nSets=s=>learning(s)||s.deload>0?2:3;
const after=l=>({A:'B',B:'C',C:'A'})[l];
const inc=(s,id)=>(s.exCfg[id]&&s.exCfg[id].inc)||(D.X[id]?D.X[id].inc:2.5);
const rest=(s,id)=>(s.exCfg[id]&&s.exCfg[id].rest)||(D.X[id]?D.X[id].rest:90);
const history=(s,id,all)=>s.log.filter(l=>all||!l.deload).map(l=>{const e=l.ex.find(e=>e.id===id&&e.sets.length);return e&&{date:l.date,...e}}).filter(Boolean).reverse();
const down=(kg,f,i)=>Math.max(i,Math.floor(kg*f/i+1e-9)*i);
function suggest(s,id,today){
 const x=D.X[id]||{r:[8,12],k:'peso'},h=history(s,id),i=inc(s,id);
 if(!h.length)return{kg:null,reps:x.r[0],why:x.k==='peso'?'Prima volta: scegli un peso con cui a fine serie ne faresti ancora 4 o 5.':'Prima volta: fermati quando la tecnica peggiora.'};
 const l=h[0],kg=l.sets[l.sets.length-1].kg,lo=Math.min(...l.sets.map(z=>z.reps)),full=l.sets.length>=(l.n||2);
 if(x.k!=='peso')return{kg:null,reps:Math.min(x.r[1],lo+(full&&!l.pain?(x.k==='secondi'?5:1):0)),why:l.pain?'L’ultima volta hai segnalato fastidio: non aumentare.':'Un po’ più dell’ultima volta, fino a '+x.r[1]+(x.k==='secondi'?' secondi.':' ripetizioni.')};
 const R=(k,reps,why)=>({kg:Math.round(k*100)/100,reps,why});
 if(l.pain)return R(down(kg,.8,i),x.r[0],'L’ultima volta hai segnalato fastidio: 20% in meno. Se torna, cambia esercizio.');
 if(s.deload>0)return R(down(kg,.8,i),x.r[0],'Settimana leggera: 20% in meno e 2 serie.');
 const lastAny=s.log.length?s.log[s.log.length-1].date:l.date;
 if(diff(lastAny,today)>=10)return R(down(kg,.9,i),x.r[0],'Rientro dopo una pausa: 10% in meno.');
 const bad=e=>e.sets.some(z=>z.reps<x.r[0]);
 if(bad(l)&&h[1]&&bad(h[1])&&h[1].sets[h[1].sets.length-1].kg<=kg)return R(down(kg,.9,i),x.r[0],'Due volte sotto '+x.r[0]+' ripetizioni: 10% in meno e si riparte.');
 if(full&&l.sets.every(z=>z.reps>=x.r[1]&&z.rpe<=(learning(s)?6:8)))return R(kg+i,x.r[0],'Tutte le serie a '+x.r[1]+' con margine: +'+String(i).replace('.',',')+' kg.');
 return R(kg,Math.max(x.r[0],Math.min(x.r[1],lo+(bad(l)?0:1))),learning(s)?'Prime 6 sedute: si impara la tecnica. Il peso sale solo se a fine serie ne faresti ancora almeno 4.':'Stesso peso: prova ad arrivare a '+x.r[1]+' ripetizioni in tutte le serie.');
}
/* Verdetto a fine esercizio: usa le stesse regole che propongono il peso la volta dopo. */
function verdict(s,sess,id){
 const e=sess.ex.find(q=>q.id===id);if(!e||!e.sets.length)return null;const x=D.X[id],z=e.sets[e.sets.length-1];
 if(sess.deload)return{dir:'resta',kg:z.kg,why:'È la settimana leggera: i pesi normali tornano alla fine.'};
 const n=suggest({...s,log:[...s.log.filter(l=>l.id!==sess.id),{...sess,ex:sess.ex.filter(q=>q.sets.length)}]},id,sess.date);
 if(x.k!=='peso'){const lo=Math.min(...e.sets.map(q=>q.reps));return{dir:e.pain?'diminuisci':n.reps>lo?'aumenta':'resta',kg:null,reps:n.reps,why:e.pain?'Hai segnalato fastidio: fanne meno o cambia esercizio.':n.why}}
 return{dir:n.kg>z.kg?'aumenta':n.kg<z.kg?'diminuisci':'resta',kg:n.kg,why:n.why};
}
/* Consiglio immediato per la serie successiva, dentro la stessa seduta. */
function setHint(s,e){
 const x=D.X[e.id],z=e.sets[e.sets.length-1];if(!z||e.pain)return e.pain?'Hai segnalato fastidio: non aumentare. Se è dolore, fermati.':'';
 const u=x.k==='secondi'?' secondi':' ripetizioni';
 if(z.reps<x.r[0])return x.k==='peso'?'Troppo pesante: per la prossima serie togli '+String(inc(s,e.id)).replace('.',',')+' kg.':'Sotto '+x.r[0]+u+': recupera un po’ di più.';
 if(z.rpe>=10)return 'Sei arrivato al limite: tieni questo peso e fermati una ripetizione prima.'.replace('questo peso',x.k==='peso'?'questo peso':'lo stesso ritmo');
 if(learning(s))return z.rpe<=7?'Sforzo giusto per imparare la tecnica.':'Per le prime sedute è un po’ troppo: meglio finire con 3 o 4 ripetizioni ancora possibili.';
 if(x.k==='peso'&&z.reps>=x.r[1]&&z.rpe<=6)return 'Leggero: se la tecnica è pulita, puoi aggiungere '+String(inc(s,e.id)).replace('.',',')+' kg già ora.';
 return 'Sforzo giusto: continua così.';
}
/* Riassunto da mandare a Claude: solo i dati utili, senza nome. */
function report(s,d,q){
 const p=s.profile,t=curTarget(s,d),n1=v=>v==null?'nessun dato':String(Math.round(v*10)/10).replace('.',','),b=[];
 const days=[...Array(14)].map((_,i)=>add(d,-1-i)).map(x=>eaten(s,x)).filter(e=>e.length),av=k=>days.length?Math.round(mean(days.map(e=>sum(e,k)))):null;
 b.push('Fammi da allenatore e nutrizionista. Analizza questi dati della mia app Palestra. Dimmi: 1) cosa sta andando bene, 2) per ogni esercizio se aumentare, restare o diminuire, e perché, 3) se calorie e proteine vanno bene, 4) una sola cosa da cambiare questa settimana. Usa parole semplici. Se i dati non bastano, dimmelo. Con dolore non farmi aumentare i carichi e mandami da un medico.');
 if(q)b.push('La mia domanda: '+q);
 b.push('DATI AL '+d,`Età ${p.age}, altezza ${p.cm} cm, partenza ${n1(p.kg)} kg, obiettivo ${n1(p.goal)} kg, ritmo ${n1(p.rate*10)==='2,5'?'0,25':String(p.rate).replace('.',',')} kg a settimana.`,`Esercizi per le gambe: ${p.legs?'attivi':'in pausa per un dolore da controllare'}. Allergie: ${p.allergies||'nessuna indicata'}.`,`Target: ${t.kcal} kcal e ${t.protein_g} g di proteine.`,
 `Peso, media 7 giorni: ora ${n1(avg7(s.weights,d))}, 7 giorni fa ${n1(avg7(s.weights,add(d,-7)))}, 21 giorni fa ${n1(avg7(s.weights,add(d,-21)))}.`,
 `Pasti, ultimi 14 giorni: ${days.length} giorni registrati${days.length?`, media ${av('kcal')} kcal e ${av('protein_g')} g di proteine`:''}.`);
 const m=s.measures;if(m.length){const f=o=>Object.entries(o).filter(([k])=>k!=='date').map(([k,v])=>k.replace('_',' ')+' '+n1(v)).join(', ');b.push('Misure in cm, '+m[m.length-1].date+': '+f(m[m.length-1])+(m.length>1?'. All’inizio, '+m[0].date+': '+f(m[0]):'')+'.')}
 b.push(s.log.length?`ALLENAMENTI (${s.log.length} in totale, ultimi ${Math.min(6,s.log.length)}; "ancora" = ripetizioni che avrei potuto fare ancora)`:'ALLENAMENTI: nessuno ancora.');
 s.log.slice(-6).forEach(l=>b.push(`${l.date}, seduta ${l.plan}${l.deload?', leggera':''}`+l.ex.map(e=>`\n- ${e.name}: ${e.sets.map(z=>`${z.kg!=null?String(z.kg).replace('.',',')+' kg x ':''}${z.reps}${(D.X[e.id]||{}).k==='secondi'?' s':''} (ancora ${z.rpe<=6?'4+':10-z.rpe})`).join('; ')}${e.pain?'. FASTIDIO':''}${e.note?'. Nota: '+e.note:''}`).join('')));
 return b.join('\n\n');
}
/* Giorni di allenamento della settimana: fatti + ancora da fare (in totale 3). */
function trainingDays(s,today,off){
 if(!s.profile)return[];
 const m=add(monday(today),7*(off||0)),week=[...Array(7)].map((_,i)=>add(m,i)),pref=s.profile.days,start=s.profile.start||today;
 const done=[...new Set(s.log.map(l=>l.date).filter(d=>week.includes(d)))];
 let need=Math.max(0,3-done.length);
 const free=week.filter(d=>d>=today&&d>=start&&!done.includes(d)&&!s.skips.includes(d));
 const pick=free.filter(d=>pref.includes(dow(d))).slice(0,need);need-=pick.length;
 while(need>0){const rest=free.filter(d=>!pick.includes(d));if(!rest.length)break;
  const busy=[...done,...pick],far=rest.find(d=>!busy.some(b=>Math.abs(diff(b,d))<2));
  // non recupera sedute a tutti i costi: niente giorni attaccati aggiunti da sola
  if(!far)break;pick.push(far);need--}
 return[...done,...pick].sort();
}

/* ---- scambio con Cucina ---- */
const SLOT=['colazione','pranzo','cena','spuntino'],ORI=['dieta','mensa','manuale','fuori'],ST=['planned','eaten','skipped','modified'];
const num=(v,max)=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=max;
function okMeal(m){return !!m&&typeof m==='object'&&typeof m.meal_id==='string'&&m.meal_id.length>0&&m.meal_id.length<200&&/^\d{4}-\d\d-\d\d$/.test(m.date)&&!isNaN(day(m.date))&&SLOT.includes(m.slot)&&ST.includes(m.status)&&num(m.kcal,6000)&&num(m.protein_g,500)}
const clean=m=>({schema_version:'1.0',meal_id:m.meal_id,date:m.date,slot:m.slot,origin:ORI.includes(m.origin)?m.origin:'dieta',title:String(m.title||'Pasto').slice(0,200),status:m.status,kcal:m.kcal,protein_g:m.protein_g,carbs_g:num(m.carbs_g,1000)?m.carbs_g:null,fat_g:num(m.fat_g,500)?m.fat_g:null,estimated:m.estimated!==false,source:['dieta','mensa','manuale','barcode'].includes(m.source)?m.source:(m.origin==='mensa'?'mensa':'dieta'),recipe_ref:m.recipe_ref?String(m.recipe_ref).slice(0,200):null});
/* Stesso meal_id = stesso pasto: importare due volte non duplica. La conferma fatta qui non viene cancellata da un "pianificato". */
function mergeMeals(s,data,channel){
 const list=Array.isArray(data)?data:data&&Array.isArray(data.meals)?data.meals:data&&data.meal_id?[data]:null,out={added:0,updated:0,same:0,bad:0};
 if(!list)return null;
 if(data.schema_version&&String(data.schema_version).split('.')[0]!=='1')return null;
 const good=[];
 for(const r of list){if(!okMeal(r)){out.bad++;continue}
  const m=clean(r),sig=JSON.stringify(m),o=s.meals.find(x=>x.meal_id===m.meal_id);good.push(m);
  if(!o){s.meals.push({...m,sig});out.added++}
  else if(o.sig===sig||!o.sig)out.same++;
  else if(o.local&&m.status==='planned'){o.sig=sig;out.same++}
  else{Object.keys(o).forEach(k=>delete o[k]);Object.assign(o,m,{sig});out.updated++}}
 if(channel&&good.length&&!out.bad){const ds=good.map(m=>m.date).sort(),ids=new Set(good.map(m=>m.meal_id));
  s.meals=s.meals.filter(m=>!(m.sig&&!m.local&&m.status==='planned'&&!ids.has(m.meal_id)&&m.date>=ds[0]&&m.date<=ds[ds.length-1]))}
 return out;
}
function exchange(s,today){
 if(!s.profile)return null;const t=curTarget(s,today);if(!t)return null;
 const strip=m=>{const{sig,local,...r}=m;return r};
 return{schema_version:'1.0',week_start:monday(today),daily_targets:{kcal:t.kcal,protein_g:t.protein_g},training_days:trainingDays(s,today,0),next_week_training_days:trainingDays(s,today,1),training_day_adjustment_kcal:0,allergies:s.profile.allergies||'',notes:'Stesso target tutti i giorni.',meals:s.meals.filter(m=>m.date>=add(today,-14)&&(!m.sig||m.local)).map(strip)};
}
function okState(o){return !!o&&o.v===1&&['targets','weights','measures','meals','log','mensa','favs','skips'].every(k=>Array.isArray(o[k]))&&o.water&&typeof o.water==='object'&&o.exCfg&&typeof o.exCfg==='object'&&'ABC'.includes(o.next)&&o.next.length===1&&o.weights.every(w=>typeof w.kg==='number'&&/^\d{4}-\d\d-\d\d$/.test(w.date))&&o.meals.every(okMeal)&&o.log.every(l=>Array.isArray(l.ex)&&l.ex.every(e=>Array.isArray(e.sets)))}
const cell=v=>{v=v==null?'':typeof v==='number'?String(v).replace('.',','):String(v);if(/^[=+\-@]/.test(v)&&isNaN(v.replace(',','.')))v="'"+v;return /[";\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csv=(h,r)=>'\ufeff'+[h,...r].map(x=>x.map(cell).join(';')).join('\r\n')+'\r\n';
function tables(s){const MK=['vita','petto','fianchi','braccio_dx','braccio_sx','coscia_dx','coscia_sx','collo'];return{
 peso:csv(['data','kg','media_7_giorni'],s.weights.map(w=>[w.date,w.kg,Math.round(avg7(s.weights,w.date)*100)/100])),
 misure:csv(['data',...MK],s.measures.map(m=>[m.date,...MK.map(k=>m[k])])),
 pasti:csv(['data','momento','pasto','stato','kcal','proteine_g','carboidrati_g','grassi_g','stima','origine','id'],[...s.meals].sort(byDate).map(m=>[m.date,m.slot,m.title,m.status,m.kcal,m.protein_g,m.carbs_g,m.fat_g,m.estimated?'si':'no',m.origin,m.meal_id])),
 allenamenti:csv(['data','seduta','esercizio','serie','kg','ripetizioni_o_secondi','rpe','fastidio','nota'],s.log.flatMap(l=>l.ex.flatMap(e=>e.sets.map((z,i)=>[l.date,l.plan,e.name,i+1,z.kg,z.reps,z.rpe,e.pain?'si':'no',e.note||'']))))}}
g.L={check,verdict,setHint,report,iso,day,add,diff,dow,monday,mean,byDate,blank,target,curTarget,avg7,eaten,sum,plan,learning,nSets,after,inc,rest,history,suggest,trainingDays,mergeMeals,exchange,okState,tables,SLOT};
if(typeof module!=='undefined')module.exports=g.L;
})(globalThis);
