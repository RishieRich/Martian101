import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(process.env.MARS_URL||'http://localhost:5173/')
 await page.waitForFunction(()=>window.mars)
 const results=await page.evaluate(async ()=>{
 const gl=document.querySelector('#scene').getContext('webgl2')
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
 let frames=0
 const chapters=new Set()
 mars.seek(0);mars.play()
 const start=performance.now()
 while(mars.playing&&performance.now()-start<75000){
 await new Promise(requestAnimationFrame)
 frames++
 chapters.add(document.getElementById('heading').innerText)
 }
 return {gpu,frames,seconds:(performance.now()-start)/1000,chapters:[...chapters],ended:mars.time===60&&!mars.playing}
 })
 console.log(JSON.stringify(results),errors)
 assert(results.ended)
 assert.equal(results.chapters.length,6)
 assert.equal(errors.length,0)
}finally{await browser.close()}
