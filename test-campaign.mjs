// Use DOM input and a controlled animation clock. No writes to game state.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {registerPlayer,waitForEntry,skipFeedback} from './test-crew-helper.mjs'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1200,height:720},acceptDownloads:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,450))}})
page.setDefaultTimeout(45000)
const capture=async id=>page.screenshot({path:'checks/sol-'+id+'.jpg',quality:91})
const act=async name=>page.evaluate(k=>{
  const el=document.querySelector('#game [data-do="'+k+'"]')
  if(!el||!el.getClientRects().length)throw Error('Missing action '+k)
  el.click()
},name)
const push=k=>page.keyboard.press(k)
const state=()=>page.evaluate(()=>solSnapshot())
const step=async n=>{
  const q=await state()
  assert.equal(q.sol.step,n,JSON.stringify(q))
  console.log('Step',n,'active seconds',Math.round(q.sol.seconds))
}
const walk=(x,z)=>page.evaluate(([x,z])=>walkTo(x,z),[x,z])
const tick=n=>page.evaluate(n=>framesSol(n),n)
const use=async()=>{await tick(2);await push('e')}
const inspect=async()=>{await use();await act('ack')}
const cycle=async()=>{await use();await tick(27)}
try{
  await page.addInitScript(()=>{
    // Drive the real game loop at deterministic intervals regardless of host GPU load.
    const queue=[]
    let now=performance.now()+500
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>{queue.push(cb);return queue.length}
    HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new Error('Test drag fallback'))
    const key=(code,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    window.framesSol=async count=>{
      for(let i=0;i<count;i++){
        now+=100
        const work=queue.splice(0)
        for(const cb of work)cb(now)
        if(i%5===0)await new Promise(raf)
      }
      await new Promise(raf)
    }
    const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
    window.walkTo=async (x,z)=>{
      const canvas=document.querySelector('#scene')
      const turn=()=>{
        const p=solSnapshot().m.p
        const angle=delta(Math.atan2(x-p.x,p.z-z)-p.yaw)
        canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'mouse',clientX:400+angle/.0036,clientY:300}))
      }
      canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'mouse',clientX:400,clientY:300,button:0}))
      turn()
      canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,pointerType:'mouse',bubbles:true}))
      const dist=()=>{const a=solSnapshot().m.p;return Math.hypot(x-a.x,z-a.z)}
      const limit=dist()*4+28
      key('KeyW',true)
      for(let i=0;i<limit&&dist()>.39;i++){
        key('ShiftLeft',dist()>2)
        await framesSol(1)
      }
      key('KeyW',false);key('ShiftLeft',false);await framesSol(4)
      if(dist()>1)throw Error('Walk blocked to '+x+','+z+' '+JSON.stringify(solSnapshot()))
    }
    window.driveTo=async (x,z)=>{
      const path=()=>{const q=solSnapshot().m.car;return [Math.hypot(x-q.x,z-q.z),delta(Math.atan2(x-q.x,q.z-z)-q.yaw)]}
      for(let i=0;i<550;i++){
        const [d,err]=path()
        if(d<7)break
        key('KeyA',err<-.05);key('KeyD',err>.05)
        key('KeyW',Math.abs(err)<.6||Math.abs(solSnapshot().m.speed)<3.5)
        await framesSol(1)
      }
      for(const code of ['KeyW','KeyA','KeyD'])key(code,false)
      key('Space',true);await framesSol(14);key('Space',false)
      if(path()[0]>10)throw Error('Drive blocked '+JSON.stringify(solSnapshot()))
    }
  })
  await page.goto('http://localhost:5173/?t=5&testSol',{timeout:100000})
  await page.waitForFunction(()=>window.solSnapshot,null,{polling:100})
  await page.evaluate(()=>document.getElementById('firstSol').click())
  await registerPlayer(page)
  await tick(4);await step(0)
  await walk(-5.05,-.6);await inspect();await step(1)
  await walk(-3.85,3.6);await walk(3.64,3.8);await inspect();await step(2)
  await walk(0,5.6);await cycle();await step(3)
  await walk(9,18);await walk(10.1,25.52);await capture('bay')
  await use();await tick(5);await step(4)
  await capture('drive')
  await push('c');await tick(3);await capture('cockpit');await push('c')
  await page.evaluate(()=>driveTo(305,114))
  await step(5)
  await capture('summit')
  await use()
  const first=(await state()).m.car
  await walk(first.x+1,first.z-3.4)
  await walk(306,109.22);await inspect();await step(6)
  await walk(first.x+1,first.z-3.4);await use()
  assert((await state()).m.driving)
  await page.evaluate(()=>driveTo(51,34))
  await use()
  const back=(await state()).m.car
  await walk(back.x+4,back.z+4);await walk(back.x+4,8);await walk(30,7);await inspect();await step(7)
  await walk(23,6.5);await use();await act('answer0');await step(8)
  await walk(15.5,6.36);await use()
  await page.evaluate(()=>{const a=document.getElementById('allocation');a.value=80;a.dispatchEvent(new Event('input',{bubbles:true}))})
  await act('apply');await step(9)
  await walk(11,8);await walk(9,14.8);await walk(-18,14.8);await walk(-18,12.42)
  await cycle();await step(10);await capture('crops')
  await walk(-18,0);await inspect();await step(11)
  await walk(-18,-8);await use();await act('answer1');await step(12)
  await walk(-18,8.72);await cycle()
  await walk(-27,35.5);await tick(85);await capture('storm')
  await walk(-35,34.43);await use()
  await act('switch0');await act('switch1');await capture('dispatch')
  await act('apply');await step(13)
  await walk(-18,20);await walk(-3,14);await walk(0,13.8);await cycle()
  await step(14)
  assert.equal((await state()).mode,'report')
  assert.match(await page.innerText('#modal'),/1,200 XP/)
  await capture('report')
  const download=page.waitForEvent('download')
  await act('save')
  const card=await download
  await card.saveAs('checks/sol-achievement.png')
  assert.equal(await card.failure(),null)
  await act('resume');await tick(3)
  await push('Escape');await act('rescue');await tick(2)
  assert.equal((await state()).sol.rescues,0)
  assert.equal(await page.innerText('#xp'),'1,200 XP')
  // Finish the survey in free roam from the recovered commons checkpoint.
  await walk(0,5.6);await cycle()
  await walk(8,18);await walk(8,25.4);await walk(4,25.4)
  await walk(15,25.4);await walk(37,28)
  await walk(47,27);await walk(47,-12);await walk(27,-13.4)
  assert.equal((await state()).sol.visited.length,10)
  await push('Tab');await act('report')
  assert.match(await page.innerText('#modal'),/Mars Pioneer/)
  assert.match(await page.innerText('#modal'),/1,350 XP/)
  await act('resume')
  await push('Escape');await act('film');await skipFeedback(page)
  await page.reload({timeout:90000})
  await page.evaluate(()=>document.querySelector('#firstSol').click())
  await waitForEntry(page)
  await tick(2);assert.equal((await state()).mode,'continue')
  await act('resume');await step(14)
  assert.equal((await state()).sol.visited.length,10)
  await push('Escape');await act('new');await act('fresh1');await tick(4)
  await step(0);assert.equal((await state()).sol.variant,1)
  assert.deepEqual(errors,[])
  console.log('PASS all six missions, report download, free roam, persistence, alternate restart')
}catch(e){
  console.log(await state().catch(()=>null))
  await capture('failure').catch(()=>{})
  throw e
}finally{await browser.close()}
