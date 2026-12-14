// Run the production entry point with a disposable OS-assigned port.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {readdir,readFile} from 'node:fs/promises'
import {once} from 'node:events'

const commit='abc12345'.repeat(5)
const server=fork(new URL('./server.mjs',import.meta.url),[],{
  env:{...process.env,PORT:'0',RAILWAY_GIT_COMMIT_SHA:commit}
})
try{
  const [{port}]=await Promise.race([
    once(server,'message',{signal:AbortSignal.timeout(10000)}),
    once(server,'exit').then(([code])=>{throw Error('Server terminated during startup: '+code)})
  ])
  const url='http://127.0.0.1:'+port+'/'
  const health=await fetch(url+'healthz')
  assert.equal(health.status,200)
  assert.deepEqual(await health.json(),{status:'ok',commit})
  const html=await fetch(url+'?t=0')
  assert.equal(html.headers.get('cache-control'),'no-cache')
  assert.match(await html.text(),/id="firstSol"/)
  const assets=await readdir('dist/assets')
  for(const name of assets){
    const path='assets/'+name
    const response=await fetch(url+path)
    assert.equal(response.status,200,name)
    assert.match(response.headers.get('cache-control'),/immutable/)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile('dist/'+path),name)
  }
  for(const path of ['package.json','assets/missing.js','.env','game/game.js']){
    assert.equal((await fetch(url+path)).status,404,path)
  }
  assert.equal((await fetch(url,{method:'HEAD'})).status,200)
  assert.equal((await fetch(url,{method:'POST'})).status,405)
  console.log('PASS production HTTP, health revision, cache policy and all',assets.length,'build assets')
  process.env.MARS_URL=url
  await import('./verify.mjs')
}finally{
  server.kill()
}
