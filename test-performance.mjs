import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {registerPlayer,skipFeedback} from './test-crew-helper.mjs'
import {preview} from 'vite'

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'localhost',port:4173,strictPort:true}})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.setDefaultTimeout(60000)
async function measure(name){
  await page.waitForTimeout(1000)
  const result=await page.evaluate(async()=>{
    const start=performance.now()
    const canvas=document.getElementById('scene')
    const gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    let frames=0
    while(performance.now()-start<8000){
      await new Promise(requestAnimationFrame)
      frames++
    }
    const seconds=(performance.now()-start)/1000
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',frames,seconds,fps:frames/seconds,
      size:[canvas.width,canvas.height],assignment:document.querySelector('#assignment strong').innerText}
  })
  console.log(name,JSON.stringify(result))
  assert(result.assignment)
}
try{
  const url='http://localhost:4173/'
  await page.goto(url+'?t=0')
  await page.waitForFunction(()=>window.mars)
  await page.click('#firstSol')
  await registerPlayer(page)
  await page.waitForSelector('#assignment')
  await measure('Commons')
  await page.keyboard.press('Escape')
  await page.click('[data-do=film]')
  await skipFeedback(page)
  // Load a test-only saved checkpoint at the bay, away from the hatch and rover.
  await page.evaluate(()=>{
    const key='martian101.sol.v1'
    const save=JSON.parse(localStorage.getItem(key))
    save.sol.step=3
    save.checkpoint.p={x:10,z:25.5,yaw:Math.PI,room:'out'}
    localStorage.setItem(key,JSON.stringify(save))
  })
  await page.reload()
  await page.click('#firstSol')
  await page.click('[data-do=resume]')
  await page.keyboard.press('e')
  await page.waitForFunction(()=>document.querySelector('#habReadout b').textContent.includes('km/h'))
  await page.keyboard.down('w')
  await measure('Rover')
  await page.keyboard.up('w')
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await page.waitForSelector('#modal.pause')
  await page.click('[data-do=film]')
  await skipFeedback(page)
  assert.equal(await page.evaluate(()=>mars.time),0)
  assert.deepEqual(errors,[])
  console.log('PASS production startup, gameplay movement, focus loss, film restore')
}finally{server.httpServer.close();await browser.close()}
