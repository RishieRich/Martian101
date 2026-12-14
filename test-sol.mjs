import assert from 'node:assert/strict'
import {newSol,score,rank,discover,advance,locations,tasks,simulate,dispatch,stabilize,systems,readSave,finish} from './game/sol.js'
import {clear,move,createMotion,sites,board,transfer,onPad,near,objective} from './game/navigation.js'
import {solution,mapPanel} from './game/panels.js'

for(let variant=0;variant<=1;variant++){
  const s=newSol(variant)
  assert.equal(score(s),0)
  assert.equal(rank(s),'Mars Arrival Crew')
  assert.equal(systems(s).supply,650)
  const start=s.suit
  simulate(s,10,true,false,3,false)
  assert(s.suit<start)
  simulate(s,10,false,false,0,false)
  assert.equal(s.suit,start)
  for(let i=0;i<tasks.length;i++){
    const [id]=tasks[i]
    assert.equal(s.step,i)
    if(i===7||i===11){
      const answer=variant+(i===11?1:0)
      assert(solution(s,id,(answer+1)%3))
      assert.equal(solution(s,id,answer),'')
    }
    if(i===8){
      assert.equal(systems(s).demand,560)
      assert(solution(s,id,null,60))
      assert.equal(solution(s,id,null,80),'')
    }
    if(i===12){
      simulate(s,30,true,false,0,false)
      assert(s.storage<2000)
      assert(dispatch(s,[0,4]).error)
      assert(!stabilize(s,[0]))
      assert.equal(dispatch(s,[0,1]).margin,variant?-10:5)
      assert(stabilize(s,variant?[0,1,2]:[0,1]))
      assert(systems(s).balance>=0)
    }else assert(advance(s,id))
    const points=score(s)
    assert(!advance(s,id));assert.equal(score(s),points)
  }
  assert.equal(s.step,finish)
  assert.equal(score(s),1200)
  for(const id of locations){discover(s,id);assert(!discover(s,id))}
  assert.equal(rank(s),'Mars Pioneer');assert.equal(score(s),1350)
  s.errors++;assert.equal(score(s),1250)
  s.visited=['hab'];assert.equal(score(s),1100)
  assert.equal(rank(s),'Martian Systems Engineer')
}
const m=createMotion()
assert.match(mapPanel(newSol(),m,false),/Arcadia Station/)
assert.match(mapPanel(newSol(),m,true),/Ridge sector/)
assert(clear(m.p.x,m.p.z,'hub',m.car))
assert(!clear(0,0,'hub',m.car))
assert(!clear(0,0,'out',m.car))
assert(!clear(368,0,'out',m.car))
assert(!clear(-18,2,'out',m.car))
assert(transfer(m,'lock'))
assert(clear(m.p.x,m.p.z,'out',m.car))
assert(!board(m))
m.p.x=8;m.p.z=29
assert(board(m))
assert(onPad(m))
for(let j=0;j<180;j++)move(m,{forward:1,side:0,brake:false},1/60)
assert(m.car.x>24);assert(!onPad(m))
const parkedOverPlayer=createMotion({car:m.car,p:{...m.car,room:'out'},driving:true})
assert(parkedOverPlayer.driving)
assert(board(parkedOverPlayer))
assert(clear(parkedOverPlayer.p.x,parkedOverPlayer.p.z,'out',parkedOverPlayer.car))
assert(!createMotion({car:{x:0,z:0,yaw:0},p:m.p,driving:true}).driving)
assert(board(m))
assert(clear(m.p.x,m.p.z,'out',m.car))
const empty=newSol()
empty.power=0
assert(simulate(empty,1,true,false,0,false))
globalThis.localStorage={getItem:()=>'{broken'}
assert.equal(readSave().sol,null)
globalThis.localStorage={getItem:()=>JSON.stringify({version:1,sol:{...newSol(),step:-1}})}
assert.equal(readSave().sol,null)
globalThis.localStorage={getItem:()=>{throw new Error('denied')}}
assert.equal(readSave().sol,null)
console.log('PASS two campaigns, resource balance, duplicate rewards, ranks, recovery, collisions, movement, saves')
