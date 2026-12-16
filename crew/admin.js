import './admin.css'

const $=id=>document.getElementById(id)
const labels={
  opens:'Page opens',registrations:'Distinct emails',players:'Active players',plays:'Play sessions',returning_players:'Returning players',
  countries:'Countries',completed:'Sessions at 6/6',average_seconds:'Avg. play time (s)',responses:'Responses',rating:'Mean rating / 5'
}
const columns=['Entered','Name','Email','Country','Active (s)','Missions','XP','Rating','Feedback','Received']
const names=new Intl.DisplayNames(['en'],{type:'region'})
let secret='',offset=0,page=[],serial=0
function append(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
for(const label of columns)append(document.querySelector('thead tr'),'th',label)
function lock(){
  serial++
  secret=''
  page=[]
  offset=0
  $('key').value=''
  $('logout').hidden=true
  $('dashboard').hidden=true
  $('signin').hidden=false
  $('stats').replaceChildren()
  document.querySelector('tbody').replaceChildren()
  $('error').textContent=''
  $('filter').checked=false
  $('deletePlayer').reset()
  $('deleteResult').textContent=''
}
async function owner(path,data){
  const r=await fetch('/api/owner'+path,{method:'POST',headers:{
    Authorization:'Bearer '+secret,'Content-Type':'application/json'
  },body:JSON.stringify(data)})
  const result=await r.json()
  if(!r.ok)throw Error(result.error)
  return result
}
async function load(at){
  const current=++serial
  $('error').textContent=''
  try{
    const result=await owner('',{offset:at,feedbackOnly:$('filter').checked})
    if(serial!==current)return
    $('signin').hidden=true
    $('dashboard').hidden=$('logout').hidden=false
    $('stats').replaceChildren()
    for(const [key,label] of Object.entries(labels)){
      const tile=append($('stats'),'article','')
      append(tile,'span',label)
      append(tile,'strong',result.stats[key]??'—')
    }
    offset=at
    const tbody=document.querySelector('tbody')
    tbody.replaceChildren()
    page=result.entries.map(item=>[
      new Date(item.entered_at).toLocaleString(),item.name,item.email,
      item.country==='--'?'—':names.of(item.country),
      item.started_at?item.seconds:'—',item.missions,item.xp,item.rating??'',item.comment??'',
      item.feedback_at?new Date(item.feedback_at).toLocaleString():''
    ])
    for(const row of page){
      const tr=append(tbody,'tr','')
      for(const field of row)append(tr,'td',field)
    }
    $('prev').disabled=offset===0
    $('next').disabled=!result.more
    $('csv').disabled=!page.length
    $('page').textContent=page.length?(offset+1)+' – '+(offset+page.length):'No entries'
  }catch(error){
    if(serial!==current)return
    lock()
    $('error').textContent=error.message
  }
}
$('signin').onsubmit=e=>{
  e.preventDefault()
  secret=$('key').value.trim()
  $('key').value=''
  load(0)
}
$('logout').onclick=lock
$('deletePlayer').onsubmit=async e=>{
  e.preventDefault()
  const email=$('deleteEmail').value.trim().toLowerCase()
  if(!confirm('Permanently delete all registrations, plays and feedback for '+email+'?'))return
  const button=e.currentTarget.querySelector('button')
  const key=secret
  button.disabled=true
  $('deleteResult').textContent='Deleting…'
  try{
    const {deleted}=await owner('/delete',{email})
    if(secret!==key)return
    $('deleteEmail').value=''
    $('deleteResult').textContent='Registrations deleted: '+deleted
    await load(0)
  }catch(error){
    if(secret===key)$('deleteResult').textContent=error.message
  }finally{button.disabled=false}
}
$('prev').onclick=()=>load(offset-50)
$('next').onclick=()=>load(offset+50)
$('filter').onchange=$('refresh').onclick=()=>load(0)
window.addEventListener('pagehide',lock)
$('csv').onclick=()=>{
  const cell=value=>{
    let text=String(value)
    if(/^\s*[=+@-]/.test(text))text="'"+text
    return '"'+text.replaceAll('"','""')+'"'
  }
  const csv=[columns,...page].map(row=>row.map(cell).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
  a.download='martian-101-crew-'+(offset+1)+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
