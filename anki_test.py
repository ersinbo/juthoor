"""Isolated test. AnkiConnect is intercepted and never contacts the user's Anki."""
from playwright.sync_api import sync_playwright,expect
import sys,json,zipfile,sqlite3,tempfile,pathlib
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845},service_workers='block')
  p.set_default_timeout(10000)
  errors=[];sent=[];updates=[];media=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  linked='juthoor-'+'a'*24
  identical=False
  def api(route):
   req=json.loads(route.request.post_data)
   action=req['action'];args=req['params']
   result={'deckNames':['Default','Juthoor'],'modelNames':['Juthoor Arabic'],'requestPermission':{'permission':'granted'},'modelFieldNames':'JuthoorID Arabic English ExampleArabic ExampleEnglish Root PartOfSpeech Source WordFormation Audio'.split(),'findNotes':[123],'notesInfo':[{'modelName':'Juthoor Arabic','fields':{'Arabic':{'value':'كَتَبَ'},'English':{'value':'wrote'},'JuthoorID':{'value':linked}}}]}.get(action)
   if identical and action=='notesInfo':result[0]['fields']={k:{'value':v} for k,v in updates[0]['fields'].items()}
   if action=='retrieveMediaFile':result='existing'
   if action=='modelTemplates':result={'Arabic':{'Front':'{{Arabic}}{{Audio}}','Back':'{{English}}'}}
   if action=='canAddNotesWithErrorDetail':
    result=[{'canAdd':False,'error':'cannot create note because it is a duplicate'} if n['fields']['JuthoorID']==linked else {'canAdd':True} for n in args['notes']]
   if action=='addNotes':sent.extend(args['notes']);result=[456]
   if action=='updateNoteFields':updates.append(args['note'])
   if action=='storeMediaFile':media.append(args['filename']);result=args['filename']
   route.fulfill(json={'result':result,'error':None},headers={'Access-Control-Allow-Origin':'*'})
  p.context.route('http://127.0.0.1:8765/**',api)
  p.goto(sys.argv[1]+'#read/s0')
  for i in [0,1]:
   p.locator('.word').nth(i).click()
   p.locator('#quick-levels button').nth(2).click()
  p.locator('[aria-label="Close word panel"]').click()
  def click(t):p.get_by_text(t,exact=True).first.click()
  click('Reading options');click('Export to Anki')
  expect(p.locator('#count')).to_contain_text('2 cards')
  assert p.evaluate('dlg.scrollWidth<=dlg.clientWidth+1')
  p.click('#toggleCards');assert p.is_disabled('#package')
  p.locator('#ankiList input').first.check()
  p.fill('#packName','Arabic practice')
  try:
   with p.expect_download() as dl:p.click('#package')
  except Exception:
   print(errors,p.inner_text('#ankiResult'));raise
  z=zipfile.ZipFile(dl.value.path())
  assert len(json.loads(z.read('media')))==1 and len(z.read('0'))>200
  conn=sqlite3.connect(':memory:');conn.deserialize(z.read('collection.anki2'))
  assert conn.execute('select count(*) from cards').fetchone()==(1,)
  print('Package passed',width,flush=True)
  if len(sys.argv)>2:dl.value.save_as(sys.argv[2])
  p.click('#linkBox summary')
  p.set_input_files('#sourceCsv',{'name':'desktop.csv','mimeType':'text/csv','buffer':(linked+',كَتَبَ,"wrote, composed"').encode()})
  p.locator('#matches select').first.select_option(linked)
  with p.expect_download() as csv:p.click('#csvNotes')
  assert linked in csv.value.path().read_text()
  click('Send directly to Anki Desktop');p.click('#connect')
  expect(p.locator('#connected')).to_be_visible()
  p.locator('#matches select').first.select_option(linked)
  p.click('#send');expect(p.locator('#ankiResult')).to_contain_text('0 added · 0 updated · 1 unchanged')
  assert not sent and not updates and not media
  p.on('dialog',lambda d:d.accept())
  p.check('#overwrite');p.locator('#ankiList input').nth(1).check()
  p.click('#send');expect(p.locator('#ankiResult')).to_contain_text('1 added · 1 updated · 0 unchanged')
  assert len(media)==2 and updates[0]['id']==123 and sent[0]['deckName']=='Juthoor'
  identical=True
  p.locator('#ankiList input').nth(1).uncheck()
  p.click('#send');expect(p.locator('#ankiResult')).to_contain_text('1 already up to date')
  assert len(media)==2 and len(updates)==1 and len(sent)==1
  identical=False
  p.click('#repairAudio');expect(p.locator('#ankiResult')).to_contain_text('1 audio repaired')
  assert list(updates[-1]['fields'])==['Audio'] and updates[-1]['fields']['Audio'].startswith('[sound:')
  assert not errors,errors
  print('Mock AnkiConnect passed',width,flush=True)
  p.close()
