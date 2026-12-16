import {score,rank,systems,timeLabel,locations,variants} from './sol.js'
import {action,title} from './panels.js'

const url=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)?
  'https://github.com/RishieRich/Martian101':location.origin+location.pathname
function result(s){
  return [
    ['Experience',score(s).toLocaleString('en-US')+' XP'],
    ['Missions','6 / 6'],
    ['Locations',s.visited.length+' / '+locations.length],
    ['Stability',systems(s).stability+'%'],
    ['Active time',timeLabel(s.finishedAt)],
    ['Scenario',variants[s.variant].name]
  ]
}
export function shareText(s){
  return 'MARTIAN 101 — FIRST SOL COMPLETE\n'+rank(s)+'\n'+result(s).map(([k,val])=>k+' '+val).join(' · ')+
    '\nCould you survive your first sol on Mars?\n'+url()
}
export function report(s){
  return title('Martian 101 &nbsp; / &nbsp; 2070','First sol complete','All 100 residents have power through the storm. Your first shift is in the log.')+
    `<div class="card"><strong>${rank(s)}</strong>${result(s).map(([a,b])=>'<div><small>'+a+'</small>'+b+'</div>').join('')}</div>
    <div class="pairs">${action('save','Download PNG')}${action('copy','Copy result')}</div>
    <div class="pairs">${action('url','Copy link')}${navigator.share?action('share','Share'):action('journal','View journal')}</div>`+
    action('resume','Explore freely','primary')+action('feedback','Feedback & LinkedIn')+
    action('film','Return to cinematic','plain')+action('new','Start another sol','plain')
}
export async function share(s,cmd){
  if(cmd==='share'){
    await navigator.share({title:'Martian 101',text:shareText(s)})
    return
  }
  if(cmd!=='save'){
    const text=cmd==='copy'?shareText(s):url()
    try{await navigator.clipboard.writeText(text)}catch{
      const field=document.createElement('textarea')
      field.value=text;document.querySelector('#sheet').append(field);field.select()
      if(!document.execCommand('copy'))return 'Select the text below to copy it.'
      field.remove()
    }
    return 'Copied to clipboard'
  }
  const canvas=document.createElement('canvas')
  canvas.width=1200;canvas.height=1200
  const ctx=canvas.getContext('2d')
  const image=new Image()
  image.src=new URL('../previews/mars-57.jpg',import.meta.url).href
  await image.decode()
  ctx.fillStyle='#161617';ctx.fillRect(0,0,1200,1200);ctx.drawImage(image,0,0,1200,675)
  const fade=ctx.createLinearGradient(0,0,0,675)
  fade.addColorStop(0,'#100e10a0');fade.addColorStop(.41,'#100e1000');fade.addColorStop(1,'#161617')
  ctx.fillStyle=fade;ctx.fillRect(0,0,1200,676)
  function text(str,x,y,size,color='#fff9ee',weight=650){
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Manrope Variable", Arial'
    ctx.fillText(str,x,y,1070)
  }
  text('M A R T I A N   1 0 1',65,94,32);text('ARCADIA   /   2070',874,94,24)
  text('FIRST SOL COMPLETE',65,518,28,'#ffad75')
  text(rank(s),61,610,78)
  result(s).forEach(([label,value],i)=>{
    const x=65+i%3*371,y=720+Math.floor(i/3)*143
    text(label.toUpperCase(),x,y,23,'#d2c8bc')
    text(value,x,y+58,41)
  })
  text('Could you survive your first sol on Mars?',65,1053,39)
  text(url(),65,1116,28,'#ffab7b')
  const a=document.createElement('a')
  a.href=canvas.toDataURL('image/png');a.download='Martian-101-first-sol.png';a.click()
  return 'Mission card ready'
}
