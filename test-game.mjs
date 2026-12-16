import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {registerPlayer,waitForEntry,skipFeedback} from './test-crew-helper.mjs'
const url=process.env.MARS_URL||'http://localhost:5173/'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
function check(page){
  page.setDefaultTimeout(45000)
  page.setDefaultNavigationTimeout(90000)
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,600))}})
}
const capture=(page,id)=>page.screenshot({path:'checks/sol-'+id+'.jpg',quality:91})
async function open(page,baseline=false){
  check(page)
  await page.goto(url+'?t=2&testSol',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.mars,null,{timeout:90000})
  const original=baseline?await filmFrame(page):null
  await page.click('#firstSol')
  await registerPlayer(page)
  await page.waitForSelector('#assignment')
  await page.waitForFunction(()=>document.querySelector('#assignment strong').textContent.length)
  return original
}
async function filmFrame(page){
  await page.evaluate(()=>{mars.clean(true);mars.seek(2)})
  const frame=await page.screenshot()
  await page.evaluate(()=>mars.clean(false))
  return frame
}
async function smoke(){
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const original=await open(page,true)
  await capture(page,'intro')
  await page.keyboard.press('m')
  await page.waitForSelector('#modal.map .ground-plan')
  await capture(page,'map')
  await page.click('[data-do=scale]')
  assert.match(await page.innerText('#modal'),/Ridge sector/)
  await page.keyboard.press('m')
  await page.keyboard.press('Tab')
  await capture(page,'journal')
  await page.keyboard.press('Tab')
  await page.mouse.click(620,430)
  await page.waitForTimeout(250)
  const lock=await page.evaluate(()=>!!document.pointerLockElement)
  console.log('Pointer lock acquired',lock)
  await page.keyboard.down('w')
  await page.waitForTimeout(900)
  await page.keyboard.up('w')
  if(lock)await page.evaluate(()=>document.exitPointerLock())
  else await page.keyboard.press('Escape')
  await page.waitForSelector('#modal.pause')
  await page.click('[data-do=film]')
  await skipFeedback(page)
  assert.equal(await page.evaluate(()=>mars.time),2)
  assert(original.equals(await filmFrame(page)),'Film changed after returning from gameplay')
  for(let n=0;n<2;n++){
    await page.click('#firstSol')
    await waitForEntry(page)
    await page.keyboard.press('Escape')
    await page.waitForSelector('#modal.pause')
    await page.click('[data-do=film]')
    await skipFeedback(page)
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(()=>mars.time),7)
  await page.click('#firstSol')
  await waitForEntry(page)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForSelector('#modal.pause')
  await page.click('[data-do=film]')
  await skipFeedback(page)
  for(const width of [320,390,760,761,800,950,1024]){
    await page.setViewportSize({width,height:690})
    const clear=await page.evaluate(()=>{
      const box=id=>document.querySelector(id).getBoundingClientRect()
      const nav=box('nav'),brand=box('.brand'),info=box('#info')
      return nav.left>=0&&nav.right<=innerWidth&&
        (nav.top>=brand.bottom||nav.left>=brand.right)&&
        (nav.top>=info.bottom||nav.right<=info.left)
    })
    assert(clear,'Film navigation overlaps at '+width)
  }
  await page.close()
  console.log('PASS mode changes, lock handling and film restore')
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await open(mobile)
  await capture(mobile,'touch')
  const cdp=await mobile.context().newCDPSession(mobile)
  const stick=await mobile.locator('#stick').boundingBox()
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const analog={x,y:y-26,id:0},finger={x:240,y:356,id:1}
  const start=await mobile.locator('#beacon span').textContent()
  await touch('touchStart',[analog])
  await touch('touchStart',[analog,finger])
  await touch('touchMove',[analog,{...finger,x:208}])
  await mobile.waitForTimeout(1050)
  await touch('touchEnd',[])
  await mobile.waitForTimeout(220)
  assert.notEqual(await mobile.locator('#beacon span').textContent(),start)
  await mobile.setViewportSize({width:844,height:390})
  await capture(mobile,'landscape')
  await mobile.tap('[data-do=pause]')
  await mobile.tap('[data-do=film]')
  await mobile.tap('#crewSkip')
  // Stage a checkpoint at the bay. All motion and actions below are touch input.
  async function bay(suit){
    await mobile.evaluate(suit=>{
      const key='martian101.sol.v1'
      const save=JSON.parse(localStorage.getItem(key))
      Object.assign(save.sol,{step:3,suit})
      save.checkpoint={p:{x:10,z:25.5,yaw:Math.PI,room:'out'}}
      localStorage.setItem(key,JSON.stringify(save))
    },suit)
    await mobile.reload()
    await mobile.tap('#firstSol')
    await mobile.tap('#sheet [data-do=resume]')
  }
  await bay(100)
  await mobile.tap('#use')
  await mobile.tap('#swap')
  const initial=await mobile.evaluate(()=>solSnapshot().m)
  assert(initial.cockpit&&initial.driving)
  const center=async id=>{
    const {x,y,width,height}=await mobile.locator(id).boundingBox()
    return {x:x+width/2,y:y+height/2,id:0}
  }
  const drive=await center('#stick')
  drive.x+=15;drive.y-=28
  await touch('touchStart',[drive])
  await mobile.waitForFunction(()=>solSnapshot().m.speed>2)
  await touch('touchEnd',[])
  const moving=await mobile.evaluate(()=>solSnapshot().m)
  assert(moving.car.yaw>initial.car.yaw)
  await capture(mobile,'touch-rover')
  await touch('touchStart',[await center('#pedal')])
  await mobile.waitForFunction(()=>solSnapshot().m.speed===0)
  await touch('touchEnd',[])
  await mobile.tap('#use')
  await mobile.waitForFunction(()=>!solSnapshot().m.driving)
  await mobile.tap('[data-do=pause]')
  await mobile.tap('[data-do=film]')
  await mobile.tap('#crewSkip')
  await bay(.18)
  await mobile.waitForSelector('#warning')
  await mobile.waitForSelector('#modal.rescue')
  await mobile.tap('[data-do=rescue]')
  const recovered=await mobile.evaluate(()=>solSnapshot())
  assert.equal(recovered.sol.step,3)
  assert.equal(recovered.sol.rescues,1)
  assert.equal(recovered.sol.suit,100)
  assert.equal(recovered.m.p.room,'hub')
  await mobile.close()
  console.log('PASS touch movement, look, resize, rover controls and emergency recovery')
  const fallback=await browser.newPage()
  await fallback.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args)}
  })
  await fallback.goto(url)
  await fallback.waitForSelector('#load a')
  assert.match(await fallback.innerText('#load'),/WebGL 2 unavailable/i)
  await fallback.close()
  console.log('PASS WebGL failure fallback')
}
try{
  await smoke()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
