// Run the production entry point with a disposable OS-assigned port.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {readdir,readFile} from 'node:fs/promises'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'

const commit='abc12345'.repeat(5)
const key=randomBytes(32).toString('hex')
const server=fork(new URL('./server.mjs',import.meta.url),[],{
  env:{...process.env,NODE_ENV:'test',DATABASE_URL:'',RAILWAY_PROJECT_ID:'',RAILWAY_ENVIRONMENT_ID:'',
    CREW_ADMIN_KEY:key,PORT:'0',RAILWAY_GIT_COMMIT_SHA:commit}
})
try{
  const [{port}]=await Promise.race([
    once(server,'message',{signal:AbortSignal.timeout(10000)}),
    once(server,'exit').then(([code])=>{throw Error('Server terminated during startup: '+code)})
  ])
  const url='http://127.0.0.1:'+port+'/'
  const health=await fetch(url+'healthz')
  assert.equal(health.status,200)
  assert.deepEqual(await health.json(),{status:'ok',commit,crew:'memory'})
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
  process.env.TEST_OWNER_KEY=key
  await import('./verify.mjs')
  const post=(path,data,headers={})=>fetch(url+'api/'+path,{
    method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)
  })
  assert.equal((await post('owner',{offset:0})).status,401)
  assert.equal((await post('enter',{profile:{email:'bad'}})).status,400)
  assert.equal((await post('enter',{},{origin:'https://example.invalid'})).status,403)
  assert.equal((await post('feedback',{comment:'test'})).status,401)
  const auth={authorization:'Bearer '+key}
  const view=await (await post('owner',{offset:0,feedbackOnly:true},auth)).json()
  assert.equal(view.stats.responses,1)
  assert.equal(view.stats.players,2)
  assert.equal(view.stats.returning_players,1)
  assert.equal(view.entries[0].rating,5)
  assert.equal(view.entries[0].email,'engineer@example.invalid')
  const first=await post('enter',{profile:{name:'Test',email:'owner@example.invalid',country:'IN'}})
  const id=(await first.json()).id
  const cookie=first.headers.get('set-cookie').split(';')[0]
  assert.match(first.headers.get('set-cookie'),/HttpOnly/)
  const other=await post('enter',{profile:{name:'Other',email:'owner@example.invalid',country:'IN'}})
  const second=other.headers.get('set-cookie').split(';')[0]
  assert.equal((await post('feedback',{id,rating:4},{cookie:second})).status,401)
  assert.equal((await post('feedback',{id,rating:6},{cookie})).status,400)
  assert.equal((await post('feedback',{id,comment:'Hi'},{cookie})).status,200)
  assert.equal((await post('progress',{id,seconds:120,xp:1350,missions:6},{cookie})).status,200)
  await post('progress',{id,seconds:10,xp:100,missions:1},{cookie})
  const final=await (await post('owner',{offset:0},auth)).json()
  assert.equal(final.stats.completed,1)
  assert.equal(final.entries.find(row=>row.name==='Test').xp,1350)
  await post('forget',{},{cookie})
  assert.equal((await post('enter',{},{cookie})).status,200)
  assert.equal((await (await post('enter',{},{cookie})).json()).register,true)
  console.log('PASS private dashboard, session isolation, input checks, progress and sign-out')
}finally{
  server.kill()
}

const offline=fork(new URL('./server.mjs',import.meta.url),[],{
  env:{...process.env,PORT:'0',NODE_ENV:'production',DATABASE_URL:'',CREW_ADMIN_KEY:''}
})
try{
  const [{port}]=await once(offline,'message',{signal:AbortSignal.timeout(10000)})
  const url='http://127.0.0.1:'+port
  assert.equal((await fetch(url+'/healthz')).status,503)
  assert.equal((await fetch(url+'/')).status,200)
  const result=await fetch(url+'/api/enter',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({profile:{email:'demo@example.invalid',name:'Demo',country:'--'}})})
  assert.equal(result.status,503)
  assert.equal(result.headers.get('set-cookie'),null)
  console.log('PASS missing production database refuses registration and keeps film available')
}finally{offline.kill()}
