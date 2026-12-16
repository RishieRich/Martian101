import assert from 'node:assert/strict'
import {daily} from './backend/digest.mjs'
import {database} from './backend/store.mjs'

const db=await database(true)
const env={DIGEST_TO:'owner@example.invalid',DIGEST_FROM:'test@example.invalid',RESEND_API_KEY:'local-test'}
const now=new Date()
const day=new Date(+now+330*60000).toISOString().slice(0,10)
const after=new Date(day+'T09:00:00+05:30')
after.setUTCDate(after.getUTCDate()+1)
const before=new Date(+after-60000)
const hash='0'.repeat(64)
await db.open()
const id=await db.enter(hash,{email:'visitor@example.invalid',name:'Private Name',country:'IN'})
await db.progress(hash,id,{seconds:75,xp:250,missions:2})
await db.feedback(hash,id,4,'Private text')
let deliveries=0
async function fakeSend(url,request){
  deliveries++
  assert.equal(url,'https://api.resend.com/emails')
  assert.equal(request.headers['Idempotency-Key'],'martian101-'+day)
  const body=JSON.parse(request.body)
  assert.equal(body.to[0],env.DIGEST_TO)
  assert.match(body.text,/Page opens · 1/)
  assert.match(body.text,/Play sessions · 1/)
  assert.match(body.text,/Average active time · 75/)
  assert.match(body.text,/Feedback entries · 1/)
  assert.doesNotMatch(body.text,/Private|visitor@/)
  return {ok:true}
}
await daily(db,env,before,fakeSend)
await daily(new Proxy({},{get(){assert.fail('Disabled digest accessed the database')}}),{},after,fakeSend)
assert.equal(deliveries,0)
await assert.rejects(daily(db,env,after,async()=>({ok:false})))
await daily(db,env,after,fakeSend)
await daily(db,env,after,fakeSend)
assert.equal(deliveries,1)
await db.purge()
console.log('PASS daily IST boundaries, aggregate-only email, failure retry and deduplication')
