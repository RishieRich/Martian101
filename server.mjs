import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {extname,join} from 'node:path'
import {gzipSync} from 'node:zlib'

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
for(const name of readdirSync(join(dist,'assets')))add('assets/'+name)

const sha=process.env.RAILWAY_GIT_COMMIT_SHA
const commit=/^[a-f0-9]{40}$/i.test(sha)?sha:null
const health=JSON.stringify({status:'ok',commit})
const server=createServer((req,res)=>{
  const path=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='GET'&&req.method!=='HEAD'){
    res.writeHead(405,{Allow:'GET, HEAD'}).end()
    return
  }
  if(path==='/healthz'){
    res.writeHead(200,{'Content-Type':'application/json'}).end(health)
    return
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
