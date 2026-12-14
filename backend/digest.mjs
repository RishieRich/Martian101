// Previous calendar day, delivered after 09:00 India time. No player data leaves in email.
export async function daily(db,env,now=new Date(),send=fetch){
  const ist=new Date(now.getTime()+330*60000)
  if(ist.getUTCHours()<9)return
  const day=new Date(ist.getTime()-86400000).toISOString().slice(0,10)
  const {DIGEST_TO:to,DIGEST_FROM:from,RESEND_API_KEY:key}=env
  if(!to||!from||!key||await db.sent(day))return
  const s=await db.summary(day)
  const text=[
    'Hi Rishie,','',
    'Martian 101 · '+day+' (India time)',
    'Page opens · '+s.opens,
    'Registered email addresses · '+s.registrations,
    'Players by distinct email · '+s.players,
    'Returning players · '+s.returning_players,
    'Play sessions · '+s.plays,
    'Sessions reaching six missions · '+s.completed,
    'Countries represented · '+s.countries,
    'Average active time · '+s.average_seconds+' seconds',
    'Feedback entries · '+s.responses,
    'Average session rating · '+(s.rating===null?'No ratings':s.rating+' / 5')
  ].join('\n')
  const response=await send('https://api.resend.com/emails',{
    method:'POST',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'martian101-'+day},
    body:JSON.stringify({from,to:[to],subject:'Martian 101 · '+day+' · '+s.players+' players',text})
  })
  if(!response.ok)throw Error('Delivery rejected')
  await db.markSent(day)
}

export function schedule(db){
  let busy=false,lastPurge=''
  async function run(){
    if(busy)return
    busy=true
    try{
      const today=new Date().toISOString().slice(0,10)
      if(today!==lastPurge){await db.purge();lastPurge=today}
      await daily(db,process.env)
    }catch{console.error('Crew maintenance or digest delivery failed. Retrying in 15 minutes.')}
    finally{busy=false}
  }
  run()
  setInterval(run,15*60000).unref()
}
