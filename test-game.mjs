import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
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
async function open(page){
  check(page)
  await page.goto(url+'?t=2&testSol',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.mars,null,{timeout:90000})
  await page.click('#firstSol')
  await page.waitForSelector('#assignment')
  await page.waitForFunction(()=>document.querySelector('#assignment strong').textContent.length)
}
async function smoke(){
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  await open(page)
  await capture(page,'intro')
  await page.keyboard.press('m')
  await capture(page,'map')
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
  assert.equal(await page.evaluate(()=>mars.time),2)
  for(let n=0;n<2;n++){
    await page.click('#firstSol')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#modal.pause')
    await page.click('[data-do=film]')
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(()=>mars.time),7)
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
  await mobile.close()
  console.log('PASS touch movement, look, resize and pause')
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
