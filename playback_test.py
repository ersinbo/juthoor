"""Media tests use real bundled MP3s and simulated network and speech failures."""
from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    p=browser.new_page(viewport={'width':360,'height':845})
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url=sys.argv[1]
    p.goto(url+'#read/s0')
    p.wait_for_selector('#listenPage')
    p.wait_for_function('navigator.serviceWorker.controller != null',timeout=60000)
    p.context.set_offline(True)
    p.click('#listenPage')
    p.wait_for_function('player?.currentTime>.08')
    p.click('#listenPage')
    t=p.evaluate('player.currentTime')
    expect(p.locator('#listenPage')).to_have_text('Resume')
    assert p.evaluate('player.paused&&session.paused')
    p.select_option('#pageRate','1.15')
    p.click('#listenPage')
    p.wait_for_function('t=>player.currentTime>t+.1&&player.playbackRate===1.15',arg=t)
    p.click('#stopPage')
    assert p.evaluate('!session&&!player')
    p.goto(url+'#read/s2')
    p.wait_for_selector('#partChoice')
    p.select_option('#partChoice','2')
    p.wait_for_function('player?.currentTime>.05')
    p.goto(url+'#samples')
    p.wait_for_selector('#readingLevels')
    assert p.evaluate('!session&&!player&&!document.querySelector(".playingLine")')
    p.goto(url+'#read/q0')
    p.wait_for_selector('#listenPage')
    p.click('#listenPage')
    expect(p.locator('#listenStatus')).to_contain_text('Recitation unavailable')
    assert p.evaluate('!session&&!player')
    p.goto(url+'#read/h0')
    p.wait_for_selector('.guide')
    p.evaluate('''()=>{window.queue=[];packedRef=()=>undefined;Object.defineProperty(window,"speechSynthesis",{value:{
      speak:u=>queue.push(u),cancel:()=>{},getVoices:()=>[]}})}''')
    p.click('#listenPage')
    p.click('#listenPage')
    p.click('#listenPage')
    assert p.evaluate("queue.length===2&&queue[0].text===queue[1].text")
    p.evaluate('queue[0].onend()')
    assert p.evaluate('session.index===0')
    p.evaluate('queue[1].onerror()')
    expect(p.locator('#listenStatus')).to_contain_text('Arabic speech unavailable')
    p.goto(url+'#read/s0')
    p.wait_for_selector('.word')
    count=p.evaluate('''async()=>{
      const files=[...new Set([...Object.values(clips),...Object.values(narration)])]
      const ctx=new AudioContext()
      for(const path of files){
        const res=await fetch(path)
        if(!res.ok)throw Error(path)
        const bytes=await res.arrayBuffer()
        const len=bytes.byteLength
        const part=await fetch(path,{headers:{Range:'bytes=10-50'}})
        if(part.status!==206||part.headers.get('Content-Range')!=='bytes 10-50/'+len||(await part.arrayBuffer()).byteLength!==41)throw Error('Range '+path)
        const audio=await ctx.decodeAudioData(bytes)
        const pcm=audio.getChannelData(0)
        let peak=0
        for(const v of pcm)peak=Math.max(peak,Math.abs(v))
        if(audio.duration<.18||peak<.03||peak>=1)throw Error(path+' '+audio.duration+' '+peak)
      }
      await ctx.close()
      return files.length
    }''')
    assert not errors,errors
    print(count,'MP3s decoded offline, with byte ranges, volume, pause, recovery and cancellation verified')
