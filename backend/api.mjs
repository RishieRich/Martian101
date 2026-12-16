import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {registration,validEmail} from '../crew/fields.js'

const digest=value=>createHash('sha256').update(value).digest()
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const cookie='mars_crew'
function reply(res,status,result){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(result))
}
async function payload(req){
  let size=0
  const chunks=[]
  for await(const chunk of req){
    size+=chunk.length
    if(size>10000)throw Error()
    chunks.push(chunk)
  }
  const data=JSON.parse(Buffer.concat(chunks).toString())
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error()
  return data
}

// Per-process, short-lived abuse limits. No network addresses go into PostgreSQL.
function limits(){
  const buckets=new Map()
  let reset=0
  return (req,group,max)=>{
    if(Date.now()>reset){buckets.clear();reset=Date.now()+60000}
    const source=process.env.RAILWAY_PROJECT_ID?req.headers['x-real-ip']:null
    const key=group+digest(String(source||req.socket.remoteAddress)).toString('hex')
    const n=(buckets.get(key)||0)+1
    if(n>max||buckets.size>=20000)return false
    buckets.set(key,n)
    return true
  }
}

export function crewAPI(getDB,adminKey){
  const allowed=limits()
  return async function api(req,res){
    const fail=(code,error)=>reply(res,code,{error})
    const ok=(result={ok:true})=>reply(res,200,result)
    const path=req.url.split('?')[0]
    if(req.method!=='POST')return fail(405,'POST required.')
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return fail(415,'JSON required.')
    if(req.headers['sec-fetch-site']==='cross-site')return fail(403,'Open the game directly.')
    const origin=req.headers.origin
    if(origin){
      try{if(new URL(origin).host!==req.headers.host)return fail(403,'Open the game directly.')}
      catch{return fail(403,'Unknown origin.')}
    }
    if(!allowed(req,'api',300))return fail(429,'Please wait a minute and retry.')
    let data
    try{data=await payload(req)}catch{return fail(400,'Check your submission and try again.')}
    const token=req.headers.cookie?.match(/(?:^|;\s*)mars_crew=([a-f0-9]{64})(?:;|$)/)?.[1]
    const hash=token?digest(token).toString('hex'):null
    function setCookie(value,seconds){
      const secure=process.env.RAILWAY_PROJECT_ID||process.env.NODE_ENV==='production'||req.socket.encrypted
      res.setHeader('Set-Cookie',cookie+'='+value+'; HttpOnly; Path=/api/; SameSite=Strict'+
        (seconds===null?'':'; Max-Age='+seconds)+(secure?'; Secure':''))
    }
    try{
      if(path==='/api/owner'||path==='/api/owner/delete'){
        if(!adminKey||adminKey.length<32)return fail(503,'Owner access is not configured.')
        if(!timingSafeEqual(digest(req.headers.authorization||''),digest('Bearer '+adminKey))){
          if(!allowed(req,'owner',8))return fail(429,'Please wait before trying again.')
          return fail(401,'Invalid access key.')
        }
        if(path==='/api/owner/delete'){
          const email=validEmail(data.email)
          if(!email)return fail(400,'Enter a valid email address.')
          return ok({deleted:await (await getDB()).deleteByEmail(email)})
        }
        if(!integer(data.offset,10000000))return fail(400,'Invalid page.')
        const db=await getDB()
        const entries=await db.list(data.offset,data.feedbackOnly===true)
        return ok({stats:await db.summary(),entries:entries.slice(0,50),more:entries.length>50})
      }
      if(path==='/api/open'){
        if(!allowed(req,'open',60))return fail(429,'Too many requests.')
        await (await getDB()).open()
        return ok()
      }
      if(path==='/api/enter'){
        if(!allowed(req,'entry',25))return fail(429,'Please wait a minute before entering again.')
        if(!data.profile){
          const db=await getDB()
          const id=hash&&await db.enter(hash)
          return ok(id?{id}:{register:true})
        }
        const profile=registration(data.profile)
        if(profile.error)return fail(400,profile.error)
        const next=randomBytes(32).toString('hex')
        const id=await (await getDB()).enter(digest(next).toString('hex'),profile)
        setCookie(next,data.remember===true?2592000:null)
        return ok({id})
      }
      if(path==='/api/forget'){
        if(hash)await (await getDB()).forget(hash)
        setCookie('',0)
        return ok()
      }
      if(!hash||typeof data.id!=='string'||!uuid.test(data.id))return fail(401,'Register again to continue.')
      let record
      if(path==='/api/progress'){
        if(!integer(data.seconds,604800)||!integer(data.missions,6)||!integer(data.xp,1350))
          return fail(400,'Invalid progress.')
        record=await (await getDB()).progress(hash,data.id,data)
      }else if(path==='/api/feedback'){
        const comment=typeof data.comment==='string'?data.comment.trim():''
        const rating=data.rating??null
        if(!allowed(req,'feedback',10))return fail(429,'Please wait before submitting again.')
        if((rating!==null&&(!integer(rating,5)||rating===0))||(!comment&&!rating)||comment.length>1500||comment.includes('\0'))
          return fail(400,'Choose a rating or add a comment of up to 1,500 characters.')
        record=await (await getDB()).feedback(hash,data.id,rating,comment||null)
      }else return fail(404,'Unknown action.')
      if(!record)return fail(401,'Your session expired. Reopen First Sol to register again.')
      ok()
    }catch{
      console.error('Crew request failed.')
      fail(503,'Crew service unavailable. Please try again shortly.')
    }
  }
}
