import {defineConfig} from 'vite'

// Local Vite runs never receive production data or send email.
async function preview(server){
  const {database}=await import('./backend/store.mjs')
  const {crewAPI}=await import('./backend/api.mjs')
  let memory
  const api=crewAPI(()=>memory??=database(true),process.env.CREW_ADMIN_KEY)
  server.middlewares.use((req,res,next)=>req.url.startsWith('/api/')?api(req,res):next())
}

export default defineConfig({
  build:{rollupOptions:{input:['index.html','admin.html']}},
  plugins:[{name:'local-crew',configureServer:preview,configurePreviewServer:preview}]
})
