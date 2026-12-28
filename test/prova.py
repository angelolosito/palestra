# Prova completa in formato telefono. Dati inventati. Uso: python3 test/prova.py
import json,subprocess,sys,time,datetime,os
from playwright.sync_api import sync_playwright as P
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SH=sys.argv[1] if len(sys.argv)>1 else None
srv=subprocess.Popen([sys.executable,'-m','http.server','8123','-d',R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
def ok(n,c):
    print('ok' if c else 'ERRORE',n)
    if not c: bad.append(n)
bad=[];err=[]
try:
 with P() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':360,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True,locale='it-IT',timezone_id='Europe/Rome',accept_downloads=True)
  g=c.new_page();g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
  g.clock.install(time=datetime.datetime(2027,1,11,14,0));g.goto('http://localhost:8123/')
  st=lambda:json.loads(g.evaluate("localStorage['palestra.v1']"));tap=lambda s:g.locator(s).first.click()
  def shot(n,full=True):
    if SH:g.screenshot(path=f'{SH}/{n}.png',full_page=full)
  shot('0');
  for k,v in dict(age='30',cm='180',kg='85',goal='80').items():g.fill(f'[name={k}]',v)
  g.check('[name=pain]');tap('form .main');ok('target calcolato',st()['targets'][0]['kcal']==2500);shot('1',False);tap('[data-a=close]')
  shot('2');tap('[data-a=weigh]');ok('1. pesata in 1 tocco, media visibile',st()['weights'][0]['kg']==85 and 'media 85,0' in g.inner_text('#app'))
  tap('[data-a=mensa]');ok('2. mensa in 1 tocco',st()['meals'][0]['kcal']==950);ok('3. somma in Oggi','950' in g.locator('.metric').first.inner_text())
  tap('[data-a=undo]');ok('annulla',len(st()['meals'])==0);tap('[data-a=mensa]')
  menu={'schema_version':'1.0','meals':[{'meal_id':'c1','date':'2027-01-11','slot':'cena','origin':'dieta','title':'Pollo <b>e</b> zucchine','status':'planned','kcal':620,'protein_g':48,'carbs_g':50,'fat_g':15,'estimated':True}]}
  F={'name':'menu.json','mimeType':'application/json','buffer':json.dumps(menu).encode()}
  g.set_input_files('#file',F);g.wait_for_timeout(200);g.set_input_files('#file',F);g.wait_for_timeout(200)
  ok('5. doppio import senza doppioni',len(st()['meals'])==2);shot('3');tap('[data-a=ate]')
  ok('2b. cena confermata con un tocco',st()['meals'][1]['status']=='eaten' and '1.570' in g.locator('.metric').first.inner_text())
  x=json.loads(g.evaluate("localStorage['scambio_palestra']"));ok('scambio in uscita',x['daily_targets']['kcal']==2500 and len(x['training_days'])==3 and any(m['meal_id']=='c1' and m['status']=='eaten' for m in x['meals']) and any(m['origin']=='mensa' for m in x['meals']))
  h=c.new_page();h.goto('http://localhost:8123/README.md');h.evaluate("m=>localStorage.setItem('scambio_dieta',JSON.stringify(m))",{'schema_version':'1.0','meals':[menu['meals'][0],{**menu['meals'][0],'meal_id':'c2','slot':'spuntino','title':'Yogurt'}]});h.close();g.wait_for_timeout(300)
  ok('scambio in entrata dal vivo','Yogurt' in g.inner_text('#app') and len(st()['meals'])==3)
  # cibo dalla tabella
  tap('[data-a=addfood]');g.fill('#q','pollo');tap('#res [data-a=food]');g.fill('[data-g="0"]','200');shot('4',False);tap('[data-a=savecomp]');ok('alimento dalla tabella',st()['meals'][-1]['kcal']==220)
  # seduta
  tap('[data-a=start]');shot('5')
  def session(kgv,rep):
    n=len(st()['active']['ex'])
    for i in range(n):
      e=st()['active']['ex'][i]
      for _ in range(e['n']):
        if g.locator('#k').count():
          if kgv is not None and not g.input_value('#k'):g.fill('#k',str(kgv))
        hi=g.evaluate("id=>D.X[id].r[1]",e['id']);g.fill('#r',str(hi if rep is None else rep));tap(f'[data-a=set][data-n="{2 if learned else 4}"]')
      if i<n-1:tap('[data-a=go][data-n="1"]')
  learned=False
  g.fill('#k','20');g.fill('#r','12');tap('[data-a=set][data-n="4"]');ok('4a. timer parte da solo',g.locator('#timer').is_visible() and '1:30' in g.inner_text('#timer'));shot('6',False)
  g.reload();ok('seduta ripresa dopo chiusura',len(st()['active']['ex'][0]['sets'])==1);tap('[data-a=tab][data-t=palestra]')
  g.clock.run_for(91000);ok('timer finisce',not g.locator('#timer').is_visible());tap('[data-a=rmset]')
  session(20,None);ok('verdetto visibile','Aumenta' in g.inner_text('#app') or 'Resta' in g.inner_text('#app'));shot('v1');tap('[data-a=finish]');ok('4b. seduta salvata',len(st()['log'])==1 and st()['next']=='B');shot('7',False);tap('[data-a=close]')
  # sei sedute, poi progressione
  for i in range(1,6):
    g.clock.set_system_time(datetime.datetime(2027,1,11+2*i,14,0));g.reload();tap('[data-a=start]');session(20,None);tap('[data-a=finish]');tap('[data-a=close]')
  ok('sei sedute',len(st()['log'])==6);g.clock.set_system_time(datetime.datetime(2027,1,23,14,0));g.reload();tap('[data-a=start]')
  ok('4c. carico proposto in aumento e 3 serie',g.input_value('#k')=='30' and st()['active']['ex'][0]['n']==3);tap('[data-a=abort]');tap('[data-a=doabort]')
  for i,k in enumerate([84.9,84.6,85.3,84.4,84.2,84.7,84]):
    g.evaluate("([d,k])=>{S.weights.push({date:d,kg:k});S.weights.sort(L.byDate);save()}",[f'2027-01-{12+i}',k])
  for t in('oggi','cibo','palestra','corpo','altro'):
    tap(f'[data-a=tab][data-t={t}]');ok('niente scorrimento laterale '+t,g.evaluate('document.documentElement.scrollWidth')<=360);shot('t-'+t)
  tap('[data-a=tab][data-t=palestra]');tap('[data-a=coach]');ok('riassunto per Claude','ALLENAMENTI (6' in g.locator('dialog').inner_text() or 'ALLENAMENTI (6' in g.locator('dialog').text_content());shot('v2',False);tap('[data-a=close]');tap('[data-a=tab][data-t=corpo]');tap('[data-a=measure]');g.fill('[name=vita]','90,5');tap('dialog .main');ok('misure',st()['measures'][0]['vita']==90.5)
  tap('[data-a=tab][data-t=altro]')
  with g.expect_download() as d:tap('[data-a=backup]')
  bk=open(d.value.path(),'rb').read();ok('6. backup leggibile',len(json.loads(bk)['log'])==6)
  with g.expect_download() as d:tap('[data-a=csv][data-k=allenamenti]')
  ok('6b. CSV',open(d.value.path(),encoding='utf-8-sig').read().count('\n')>50)
  g.evaluate('localStorage.clear()');g.reload();g.set_input_files('#file',{'name':'b.json','mimeType':'application/json','buffer':bk});g.wait_for_timeout(300);ok('ripristino',len(st()['log'])==6)
  g.set_input_files('#file',{'name':'b.json','mimeType':'application/json','buffer':b'{"v":1}'});g.wait_for_timeout(200);ok('backup rotto rifiutato',len(st()['log'])==6)
  g.evaluate('navigator.serviceWorker.ready.then(()=>1)');g.reload();c.set_offline(True);g.reload();ok('funziona offline','Oggi' in g.inner_text('#nav'));c.set_offline(False)
  g.emulate_media(color_scheme='dark');tap('[data-a=tab][data-t=oggi]');shot('scuro');tap('[data-a=start]');shot('scuro2')
  ok('nessun errore: '+'; '.join(err),not err)
finally:srv.terminate()
print('ERRORI: '+', '.join(bad) if bad else 'Tutto a posto');sys.exit(bool(bad))
