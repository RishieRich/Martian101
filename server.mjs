import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {extname,join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {database} from './backend/store.mjs'
import {crewAPI} from './backend/api.mjs'
import {schedule} from './backend/digest.mjs'

const port=Number(process.env.PORT??8080)
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid PORT')

const dist=join(import.meta.dirname,'dist')
const types={
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.jpg':'image/jpeg', '.png':'image/png'
}
// Load this small Vite build once. No request path is ever passed to the filesystem.
const files=new Map()
function add(path){
  const type=types[extname(path)]
  if(!type)throw new Error('Unknown build asset type: '+path)
  const body=readFileSync(join(dist,path))
  const gzip=type.startsWith('text/')?gzipSync(body):null
  files.set('/'+path,{type,body,gzip})
}
add('index.html')
files.set('/',files.get('/index.html'))
add('admin.html')
files.set('/admin',files.get('/admin.html'))
for(const name of readdirSync(join(dist,'assets')))add('assets/'+name)

const sha=process.env.RAILWAY_GIT_COMMIT_SHA
const commit=/^[a-f0-9]{40}$/i.test(sha)?sha:null
const production=process.env.NODE_ENV==='production'||!!process.env.RAILWAY_PROJECT_ID||!!process.env.RAILWAY_ENVIRONMENT_ID
const memory=!production&&!process.env.DATABASE_URL
let connection
function getDB(){
  return connection??=database(memory).then(db=>{
    if(!memory)schedule(db)
    return db
  }).catch(error=>{
    connection=null
    throw error
  })
}
if(memory)console.log('Local crew data is in memory and will reset on restart.')
else if(!process.env.DATABASE_URL)console.error('Set DATABASE_URL to enable crew registration.')
const api=crewAPI(getDB,process.env.CREW_ADMIN_KEY)
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  if(path.startsWith('/api/'))return api(req,res)
  if(req.method!=='GET'&&req.method!=='HEAD'){
    res.writeHead(405,{Allow:'GET, HEAD'}).end()
    return
  }
  if(path==='/healthz'){
    res.writeHead(200,{'Content-Type':'application/json'})
    res.end(JSON.stringify({status:'ok',commit}))
    return
  }
  if(path==='/readyz'){
    res.setHeader('Content-Type','application/json')
    try{
      await (await getDB()).ready()
      res.end(JSON.stringify({status:'ok',crew:memory?'memory':'postgres'}))
    }catch{
      res.writeHead(503).end(JSON.stringify({status:'unavailable'}))
    }
    return
  }
  if(path==='/admin'||path==='/admin.html'){
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    res.setHeader('X-Robots-Tag','noindex')
  }
  const file=files.get(path)
  if(!file){
    res.writeHead(404).end()
    return
  }
  const gzip=file.gzip&&req.headers['accept-encoding']?.split(',').some(value=>value.trim()==='gzip')
  const data=gzip?file.gzip:file.body
  if(file.gzip)res.setHeader('Vary','Accept-Encoding')
  if(gzip)res.setHeader('Content-Encoding','gzip')
  res.writeHead(200,{
    'Content-Type':file.type,
    'Content-Length':data.length,
    'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'
  })
  res.end(data)
})
server.listen(port,'0.0.0.0',()=>{
  console.log('Martian 101 listening on 0.0.0.0:'+server.address().port,commit??'')
  process.send?.({port:server.address().port})
})
