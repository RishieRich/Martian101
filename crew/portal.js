import './portal.css'
import {countries,profileURL,registration} from './fields.js'
import {finish,mission,score} from '../game/sol.js'

async function post(action,body={},keepalive=false){
  const response=await fetch('/api/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
    keepalive,signal:AbortSignal.timeout(action==='enter'?20000:12000)
  })
  if(!response.ok){
    const result=await response.json().catch(()=>null)
    throw Object.assign(new Error(result?.error||'Could not reach the station. Check your connection and try again.'),{status:response.status})
  }
  return response.json()
}

const follow=`<a class="crew-link" href="${profileURL}" target="_blank" rel="noopener noreferrer">
  <b aria-hidden="true">in</b><span>Follow Rishikesh on LinkedIn</span><span aria-hidden="true">↗</span></a>`

export function crewPortal(){
  const panel=document.createElement('dialog')
  panel.id='crewPortal'
  panel.setAttribute('aria-labelledby','crewTitle')
  document.getElementById('stage').append(panel)
  const find=q=>panel.querySelector(q)
  let cancel,play,progress,elapsed=0,last=0,submitted=false,forgetting=false
  function show(title,subtitle,body,onClose){
    panel.removeAttribute('aria-busy')
    cancel=onClose
    panel.innerHTML=`<div class="crew-art">
      <div class="crew-mark">Martian 101 &nbsp; / &nbsp; ${subtitle}</div>
      <h2 id="crewTitle">${title}</h2>
      <button type="button" id="crewClose" aria-label="Close dialog">×</button>
    </div><div class="crew-body">${body}
      <p class="crew-error" role="alert"></p>
    </div>`
    find('#crewClose').onclick=()=>cancel()
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  function close(){
    panel.removeAttribute('aria-busy')
    panel.close()
    panel.replaceChildren()
    cancel=null
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();cancel?.()})
  function error(e){
    find('.crew-error').textContent=e instanceof TypeError||e instanceof SyntaxError||e.name==='TimeoutError'?
      'Could not reach the station. Check your connection and try again.':e.message
  }
  function busy(value){
    find('#crewOffline')?.remove()
    find('form')?.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=value)
    find('#crewClose').disabled=value
    panel.toggleAttribute('aria-busy',value)
  }
  async function enter(start,back){
    if(panel.open)return
    const abandon=()=>{close();back()}
    const begin=id=>{
      play=id
      elapsed=last=0
      progress=null
      submitted=false
      close()
      start()
    }
    function entryError(e){
      error(e)
      if(e.status!==503&&!(e instanceof TypeError)&&e.name!=='TimeoutError')return
      const button=document.createElement('button')
      button.id='crewOffline'
      button.textContent='Play without saving'
      button.onclick=()=>begin(null)
      find('.crew-body').append(button)
      button.scrollIntoView({block:'nearest'})
    }
    show('First Sol','Arcadia Station','<p>Checking crew registration…</p>',abandon)
    const check=find('.crew-body')
    try{
      const result=await post('enter')
      if(!check.isConnected)return
      if(result.id){begin(result.id);return}
    }catch(e){
      if(!check.isConnected)return
      show('Station offline','Crew access','<button class="crew-primary">Try again</button>',abandon)
      entryError(e)
      find('.crew-primary').onclick=()=>{close();enter(start,back)}
      return
    }
    show('Join the crew','Sol 01',`
      <p>Register for your first shift as a systems engineer at Arcadia Station.</p>
      <form id="crewRegister" autocomplete="off">
        <label>Email address<input name="email" type="email" maxlength="254" required placeholder="you@example.com"></label>
        <label>Full name<input name="name" maxlength="80" required placeholder="Your name"></label>
        <label>Country or region<select name="country" required>
          <option value="" disabled selected>Select your country</option>
        </select></label>
        <label class="crew-check"><input type="checkbox" name="remember">Remember me on this device for 30 days</label>
        <p class="crew-note">Rishikesh Pote keeps these details, time played, progress and any feedback for up to 180 days to improve the game. No marketing. <a href="${profileURL}" target="_blank" rel="noreferrer">Contact Rishikesh</a> for deletion.</p>
        <button type="submit" class="crew-primary">Begin first sol <span>→</span></button>
      </form>`,abandon)
    const form=find('form')
    const names=new Intl.DisplayNames(['en'],{type:'region'})
    const select=find('select')
    for(const code of countries.slice().sort((a,b)=>names.of(a).localeCompare(names.of(b),'en')))
      select.add(new Option(names.of(code),code))
    select.add(new Option('Prefer not to say','--'))
    if(!matchMedia('(pointer:coarse)').matches)find('[name=email]').focus()
    form.onsubmit=async e=>{
      e.preventDefault()
      const fields=Object.fromEntries(new FormData(form))
      const profile=registration(fields)
      if(profile.error){error(new Error(profile.error));return}
      busy(true)
      try{
        const result=await post('enter',{profile,remember:!!fields.remember})
        if(form.isConnected)begin(result.id)
      }catch(e){
        if(form.isConnected){busy(false);entryError(e)}
      }
    }
  }

  function feedback(done,leaving=false){
    if(panel.open)return
    if((!play||submitted)&&leaving){done();return}
    const finish=()=>{close();done()}
    const dismiss=leaving?'Return to cinematic':'Back to game'
    const footer=`<button type="button" id="crewSkip">${dismiss}</button>`
    if(!play){
      show('Crew records are offline','Field notes',`<p>Feedback is unavailable for this run.</p>${follow}${footer}`,finish)
      find('#crewSkip').onclick=finish
      return
    }
    function thanks(){
      show('Thank you, crew','Transmission received',`<p>Your feedback is saved. Follow Rishikesh for the next update to Martian 101.</p>${follow}${footer}`,finish)
      find('#crewSkip').onclick=finish
      find('#crewSkip').focus()
    }
    if(submitted){thanks();return}
    show('How was your sol?','Field notes',`
      <p>Help shape the next mission. Feedback is optional.</p>
      <form id="crewFeedback">
        <fieldset><legend>Rate your experience</legend><div class="crew-stars">
          ${[1,2,3,4,5].map(n=>`<label><input type="radio" name="rating" value="${n}" aria-label="${n} out of 5"><span aria-hidden="true">★</span></label>`).join('')}
        </div></fieldset>
        <label>What should we add or improve?<textarea name="comment" rows="3" maxlength="1500" placeholder="A new mission, a feature, or something that felt off…"></textarea></label>
        <p class="crew-note">Your response is shared privately with Rishikesh and linked to this play session.</p>
        <button class="crew-primary" type="submit">Send feedback <span>→</span></button>
      </form>${follow}${footer}`,finish)
    find('#crewSkip').onclick=finish
    const form=find('form')
    form.onsubmit=async e=>{
      e.preventDefault()
      const data=new FormData(form)
      const rating=Number(data.get('rating'))||null
      const comment=data.get('comment').trim()
      if(!rating&&!comment){error(new Error('Choose a rating or add a comment.'));return}
      busy(true)
      try{
        await post('feedback',{id:play,rating,comment})
        if(form.isConnected){submitted=true;thanks()}
      }catch(e){if(form.isConnected)error(e)}
      finally{if(form.isConnected)busy(false)}
    }
  }
  const pending=new Set()
  function flush(){
    if(!play||!progress||forgetting)return
    last=elapsed
    const update=post('progress',progress,true).catch(()=>{}).finally(()=>pending.delete(update))
    pending.add(update)
  }
  function track(sol,dt){
    if(!play)return
    elapsed+=dt
    const missions=sol.step===finish?6:mission(sol)
    const changed=!progress||progress.missions!==missions
    if(changed||progress.seconds!==Math.floor(elapsed)){
      progress={id:play,seconds:Math.floor(elapsed),missions,xp:score(sol)}
    }
    if(changed||elapsed-last>=60)flush()
  }
  window.addEventListener('pagehide',flush)
  post('open',{},true).catch(()=>{})
  return {enter,feedback,track,flush,get open(){return panel.open},
    get offline(){return play===null},
    end(){flush();play=progress=null},
    async forget(){
      flush()
      forgetting=true
      try{
        await Promise.all(pending)
        await post('forget')
        play=progress=null
      }finally{forgetting=false}
    }
  }
}
