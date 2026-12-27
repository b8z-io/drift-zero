import { Car, Score } from '../src/physics.js';
import * as L from '../src/layout.js';
let crashes=0,air=0,maxAir=0,nan=0,inside=0,stuck=0,drift=0,T=0,vmax=0; const c=new Car(),s=new Score();
let i={steer:0,throttle:1,brake:0,hand:0},banks=[];
for(let run=0;run<20;run++){const p=L.roads[0].pts[(run*37)%L.roads[0].pts.length];run%3?c.reset({x:p[0],z:p[1],h:run}):c.reset();let still=0;
 for(let k=0;k<120*60;k++){if(k%40===0)i={steer:Math.random()<.3?0:Math.random()*2-1,throttle:+(Math.random()<.85),brake:+(Math.random()<.08),hand:+(Math.random()<.15)};
  if(still>1.2)i={steer:1,throttle:0,brake:1,hand:0};
  c.step(1/120,i);const r=s.update(1/120,c,()=>{});if(r)banks.push(r.banked);T++;still=c.speed<1?still+1/120:Math.max(0,still-1/240);
  for(const e of c.events){if(e.t==='crash')crashes++;if(e.t==='land'&&e.air>.3){air++;maxAir=Math.max(maxAir,e.air)}}c.events=[];
  if(!Number.isFinite(c.x+c.y+c.h+c.vx))nan++;vmax=Math.max(vmax,c.speed);drift+=c.drifting;
  if(L.buildings.some(b=>Math.abs(c.x-b.x)<b.w/2-.3&&Math.abs(c.z-b.z)<b.d/2-.3))inside++;if(still>8){stuck++;still=0}}}
console.log({minutes:T/7200,crashes,air,maxAir,nan,inside,stuck,driftPct:(drift/T*100).toFixed(0),vmax,bestBank:Math.max(...banks),propsBad:c.props.filter(p=>!Number.isFinite(p.x+p.y)).length});
for(const r of L.ramps){const c=new Car();c.props=[];c.reset({x:r.x-r.s*22,z:r.z-r.c*22,h:r.a});c.vx=r.s*24;c.vz=r.c*24;let o='';for(let k=0;k<360;k++){c.step(1/120,{steer:0,throttle:1,brake:0,hand:0});for(const e of c.events)o+=e.t+(e.air?e.air.toFixed(2):'')+' ';c.events=[]}console.log('ramp',r.x,r.z,o)}
