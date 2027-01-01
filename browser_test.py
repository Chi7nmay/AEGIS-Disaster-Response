from playwright.sync_api import sync_playwright
import tempfile, pathlib,os
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 errors=[]
 def client(w):
  t=b.new_page(viewport=dict(width=w,height=900))
  t.set_default_timeout(6000)
  t.on('pageerror', lambda e:errors.append(str(e)))
  t.goto(os.getenv('URL','http://localhost:3031/nashik/'))
  t.wait_for_function("document.querySelector('#net').textContent==='Cached offline' && !!navigator.serviceWorker.controller")
  t.context.set_offline(True)
  t.reload()
  t.wait_for_selector('#detail h2')
  assert t.evaluate('document.body.scrollWidth<=innerWidth')
  return t
 def act(t,a):
  t.locator('[data-a="'+a+'"]:visible').first.click()
 def submit(t):
  t.locator('form button.blue').click()
 def close(t):act(t,'close')
 def get(t,name):
  with t.expect_download() as dl:t.locator('a[download]').click()
  f=pathlib.Path(temp)/(name+'.png');dl.value.save_as(f);close(t);return f
 def scan(t,f,role='Courier'):
  act(t,'relay')
  t.select_option('#role',role)
  t.set_input_files('#file',f)
 def done(t):
  t.wait_for_selector('dialog',state='hidden')
 a,m,d=[client(w) for w in (390,780,1400)]
 print('Three cached contexts reloaded offline',flush=True)
 act(a,'create');a.fill('[name=note]','Training only '+'x'*125);submit(a)
 msg=get(a,'start')
 assert 'Pending' in a.inner_text('#detail')
 scan(m,msg);done(m);act(m,'send')
 second=get(m,'out')
 scan(d,second,'Desk');done(d)
 scan(d,second,'Desk');d.wait_for_selector('#error:visible');assert 'Duplicate' in d.inner_text('#error');close(d)
 act(d,'assign:M1')
 assert '1.41 km' in d.inner_text('#detail')
 act(d,'closures');d.check('[name="1"]');submit(d)
 assert '1.92 km' in d.inner_text('#detail') and 'Medic 01' in d.inner_text('#detail')
 act(d,'reply');r=get(d,'assignment')
 act(d,'closures');d.check('[name="2"]');d.check('[name="3"]');submit(d)
 assert 'Assignment held' in d.inner_text('#detail')
 print('Duplicate, same-unit reroute and isolation passed',flush=True)
 scan(m,r);done(m);act(m,'reply');scan(a,get(m,'back'));done(a)
 a.reload();a.wait_for_selector('#detail .bad')
 assert 'Assigned · M1' in a.inner_text('#detail') and 'Pending' in a.inner_text('#detail')
 act(d,'release');act(d,'reply');scan(m,get(d,'release'));done(m);act(m,'reply');scan(a,get(m,'updated'));done(a)
 assert 'Released' in a.inner_text('#detail')
 scan(a,r);a.wait_for_selector('#error:visible');assert 'Stale' in a.inner_text('#error');close(a)
 print('Receipt persistence, release and stale refusal passed',flush=True)
 act(d,'trials');d.fill('[name=pair]','TEST');d.fill('[name=devices]','D1');submit(d);act(d,'history')
 d.select_option('[name=failure]','Outbound');submit(d);d.wait_for_selector('[data-a=csv]')
 with d.expect_download() as dl:act(d,'csv')
 assert 'Outbound' in dl.value.path().read_text()
 close(d);act(d,'plan');act(d,'apply')
 act(d,'settings');d.check('form input[type=checkbox]');submit(d)
 d.wait_for_selector('[data-a=create]')
 d.wait_for_selector('#detail h2:text("Ready for a drill")')
 print('Synthetic observer failure and CSV export, batch and reset passed',flush=True)
 assert not errors,errors
