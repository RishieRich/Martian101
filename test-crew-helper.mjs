import assert from 'node:assert/strict'

export async function registerPlayer(page){
  assert(['localhost','127.0.0.1'].includes(new URL(page.url()).hostname),'Use a local test server')
  await page.waitForFunction(()=>document.querySelector('#crewRegister'),null,{polling:100})
  await page.evaluate(()=>{
    const form=document.getElementById('crewRegister')
    form.elements.name.value='Alex Example'
    form.elements.email.value='alex@example.invalid'
    form.elements.country.value='IN'
    form.elements.remember.checked=true
    form.requestSubmit()
  })
  await waitForEntry(page)
}
export function waitForEntry(page){
  return page.waitForFunction(()=>!document.querySelector('#game').hidden,null,{polling:100})
}
export async function skipFeedback(page){
  await page.evaluate(()=>document.querySelector('#crewSkip').click())
}
