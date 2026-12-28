const a=require('assert');const L=require('../logica.js');let n=0;const t=(x,f)=>{f();n++;console.log('ok',x)};
const P={age:30,cm:180,kg:85,goal:80,sex:'M',activity:1.5,rate:.25,days:[0,2,4],start:'2027-01-01'};
const S=()=>({...L.blank(),profile:{...P},targets:[{date:'2027-01-01',kcal:2400,protein_g:140}]});
const ses=(date,id,sets,o={})=>({id:date,date,plan:'A',ex:[{id,name:id,n:3,sets,...o}]});
const many=(s,date)=>{for(let i=0;i<6;i++)s.log.push(ses(date,'x',[{kg:1,reps:1,rpe:8}]))};
const set=(kg,reps,rpe=8)=>[1,2,3].map(()=>({kg,reps,rpe}));
t('target',()=>{const r=L.target(P);a.equal(r.bmr,1830);a.equal(r.kcal,2500);a.equal(r.protein_g,140);a.equal(r.weeks,20);a(!r.block);a(L.target({...P,goal:55}).block);a(L.target({...P,age:16}).block);a(L.target({...P,kg:60,goal:59,cm:160,activity:1.2,rate:.5}).block)});
t('media 7 giorni',()=>{a.equal(L.avg7([{date:'2027-01-01',kg:90},{date:'2027-01-02',kg:80},{date:'2027-01-08',kg:82}],'2027-01-08'),81)});
t('progressione +',()=>{const s=S();many(s,'2027-01-04');s.log.push(ses('2027-01-06','chest_press',set(20,12)));a.equal(L.suggest(s,'chest_press','2027-01-08').kg,22.5)});
t('RPE 9 non aumenta',()=>{const s=S();many(s,'2027-01-04');s.log.push(ses('2027-01-06','chest_press',set(20,12,9)));a.equal(L.suggest(s,'chest_press','2027-01-08').kg,20)});
t('apprendimento prudente',()=>{const s=S();s.log.push(ses('2027-01-06','chest_press',set(20,12,8)));a.equal(L.suggest(s,'chest_press','2027-01-08').kg,20)});
t('serie mancante non aumenta',()=>{const s=S();many(s,'2027-01-04');s.log.push(ses('2027-01-06','chest_press',set(20,12).slice(0,2)));a.equal(L.suggest(s,'chest_press','2027-01-08').kg,20)});
t('due fallimenti -10%',()=>{const s=S();many(s,'2027-01-04');s.log.push(ses('2027-01-06','chest_press',set(50,6)),ses('2027-01-08','chest_press',set(50,6)));a.equal(L.suggest(s,'chest_press','2027-01-10').kg,45)});
t('fastidio, pausa, scarico',()=>{const s=S();many(s,'2027-01-04');s.log.push(ses('2027-01-06','chest_press',set(50,12),{pain:true}));a.equal(L.suggest(s,'chest_press','2027-01-08').kg,40);s.log[6].ex[0].pain=false;a.equal(L.suggest(s,'chest_press','2027-01-20').kg,45);s.deload=3;a.equal(L.suggest(s,'chest_press','2027-01-08').kg,40)});
t('giorni flessibili',()=>{const s=S();a.deepEqual(L.trainingDays(s,'2027-01-11'),['2027-01-11','2027-01-13','2027-01-15']);s.skips=['2027-01-11'];const d=L.trainingDays(s,'2027-01-11');a.equal(d.length,3);a(!d.includes('2027-01-11'));s.skips=[];s.log.push(ses('2027-01-12','x',set(1,1)));a.equal(L.trainingDays(s,'2027-01-12').length,3);a.deepEqual(L.trainingDays({...S(),profile:{...P,start:'2027-02-01'}},'2027-01-11'),[])});
const M={schema_version:'1.0',meal_id:'d1',date:'2027-01-15',slot:'cena',origin:'dieta',title:'Pasta',status:'planned',kcal:650,protein_g:45,carbs_g:70,fat_g:18,estimated:true};
t('doppio import',()=>{const s=S();a.equal(L.mergeMeals(s,[M]).added,1);const r=L.mergeMeals(s,{schema_version:'1.0',meals:[M]});a.equal(r.same,1);a.equal(s.meals.length,1)});
t('conferma conservata e rimandata',()=>{const s=S();L.mergeMeals(s,[M],1);Object.assign(s.meals[0],{status:'eaten',local:true});L.mergeMeals(s,[{...M,kcal:700}],1);a.equal(s.meals[0].status,'eaten');a.equal(L.exchange(s,'2027-01-15').meals[0].status,'eaten')});
t('menu cambiato',()=>{const s=S();L.mergeMeals(s,[M],1);L.mergeMeals(s,[{...M,meal_id:'d2'}],1);a.deepEqual(s.meals.map(m=>m.meal_id),['d2'])});
t('dati sbagliati rifiutati',()=>{const s=S();a.equal(L.mergeMeals(s,[{...M,kcal:'x'}]).bad,1);a.equal(L.mergeMeals(s,{foo:1}),null);a.equal(L.mergeMeals(s,{schema_version:'2.0',meals:[M]}),null);a(!L.okState({v:1}));a(L.okState(JSON.parse(JSON.stringify(S()))))});
t('csv',()=>{const s=S();s.weights=[{date:'2027-01-01',kg:85.5}];a(L.tables(s).peso.includes('2027-01-01;85,5;85,5'))});
console.log(n+' prove superate');

/* controllo dei progressi */
{const D0='2027-02-28',mk=(from,perDay,o={})=>{const s=S();s.targets=[{date:'2027-01-25',kcal:2400,protein_g:140}];for(let i=35;i>=0;i--)s.weights.push({date:L.add(D0,-i),kg:from-perDay*(35-i)});
 for(let i=1;i<=14;i++)for(const [z,k] of [['colazione',500],['pranzo',900],['cena',o.k||950]])s.meals.push({meal_id:i+z,date:L.add(D0,-i),slot:z,status:'eaten',kcal:k,protein_g:40});return s};
t('controllo: ritmo giusto, niente cambi',()=>{const r=L.check(mk(85,.25/7),D0);a.equal(r.tipo,'bene');a(!r.kcal)});
t('controllo: fermo e costante, -150',()=>{const r=L.check(mk(85,0),D0);a.equal(r.tipo,'fermo');a.equal(r.kcal,2250)});
t('controllo: fermo ma mangia di più',()=>{const r=L.check(mk(85,0,{k:1400}),D0);a.equal(r.tipo,'pasti');a(!r.kcal)});
t('controllo: senza pasti non taglia',()=>{const s=mk(85,0);s.meals=[];a.equal(L.check(s,D0).tipo,'dati')});
t('controllo: troppo veloce, +150',()=>{const r=L.check(mk(85,1.1/7),D0);a.equal(r.tipo,'veloce');a.equal(r.kcal,2550)});
t('controllo: vita in calo, non taglia',()=>{const s=mk(85,0);s.measures=[{date:'2027-01-30',vita:92},{date:'2027-02-26',vita:90}];a.equal(L.check(s,D0).tipo,'bene')});
t('controllo: mai sotto il minimo',()=>{const s=mk(85,0);s.targets[0].kcal=1900;s.meals.forEach(m=>m.kcal=600);const r=L.check(s,D0);a.equal(r.tipo,'limite');a(!r.kcal)});
t('controllo: target appena cambiato, aspetta',()=>{const s=mk(85,0);s.targets.push({date:'2027-02-20',kcal:2250,protein_g:140});a.equal(L.check(s,D0).tipo,'attesa')});
t('controllo: obiettivo raggiunto',()=>{const s=mk(81,.3/7);a.equal(L.check(s,D0).tipo,'arrivo')})}
