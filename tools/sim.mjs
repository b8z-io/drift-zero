import { Car } from '../src/physics.js';
import * as L from '../src/layout.js';
console.log('buildings',L.buildings.length,'trees',L.trees.length,'props',L.props.length);
const open={x:-212,z:180,h:0};
function run(name,at,secs,f,log=.5){const c=new Car();c.props=[];c.reset(at);if(at.v){c.vx=Math.sin(at.h)*at.v;c.vz=Math.cos(at.h)*at.v}
 console.log('--',name);let n=0;for(let t=0;t<secs;t+=1/120){c.step(1/120,{steer:0,throttle:0,brake:0,hand:0,...f(t)});
 if(t>=n){n+=log;console.log(t.toFixed(1),'v',c.speed.toFixed(1),'slip',(c.slip*57.3).toFixed(0),'yaw',c.yaw.toFixed(2),c.drifting?'D':'-',c.grounded?'':'AIR','x',c.x.toFixed(0),'z',c.z.toFixed(0),c.events.map(e=>e.t).join());c.events=[]}}}
const s={x:35,z:-105,h:0};
run('straight',s,5,t=>({throttle:1}),1);
run('grip turn',{x:-35,z:-105,h:0,v:14},2,t=>({throttle:1,steer:.5}));
run('hb donut',{x:-212,z:180,h:1.57,v:14},6,t=>({throttle:1,steer:1,hand:t<.4?1:0}));
run('release',{x:-35,z:-100,h:0,v:26},4,t=>({throttle:1,steer:t<1.2?.6:t<1.5?-.3:0,hand:t<.3?1:0}),.25);
run('brake',{x:35,z:-105,h:0,v:35},3,t=>({brake:1}),.5);
