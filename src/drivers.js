// Who drives what. pow/grip/top are multipliers on the house car; m is the body shape in metres.
export const DRIVERS = {
  andy: { name: 'Andy', car: 'Mercedes EQC', plate: 'ANDY', note: 'Two and a half tonnes of silent menace.', paint: 0x101114, neon: 0xe8f4ff, sw: '#101114', pow: 1.1, grip: 1.02, top: 1.04, sound: 'ev',
    m: { L: 4.5, W: 1.9, belt: 1.0, roof: 1.55, hood: .96, ws: .95, rf: .2, rake: .75, cp: .34, zf: 1.4, zr: -1.4, tail: 'bar', slim: true, soft: 1.1 } },
  tim: { name: 'Tim', car: 'Renault Scenic', plate: 'TIM', note: 'Passed its MOT. Nobody knows how.', paint: 0x6a6f73, neon: 0x9aa4ad, sw: '#8b9094', pow: .88, grip: .93, top: .84, sound: 'diesel', smoke: true, wobble: .012,
    m: { L: 4.2, W: 1.84, belt: .98, roof: 1.66, hood: .94, ws: 1.25, rf: .35, rake: .4, cp: .22, zf: 1.36, zr: -1.3, tail: 'tall', soft: 1.7 } },
  david: { name: 'David', car: 'Mazda CX-3', plate: 'DAVID', note: 'Small, blue, keen to change direction.', paint: 0x1f56b8, neon: 0x2f7bff, sw: '#1f56b8', pow: 1, grip: 1.06, top: .96, sound: 'petrol',
    m: { L: 4.15, W: 1.82, belt: 1.0, roof: 1.48, hood: .93, ws: .82, rf: .05, rake: .7, cp: .3, cpCol: 0x15161a, zf: 1.32, zr: -1.3, clad: true, slim: true } },
  brandon: { name: 'Brandon', car: 'Citroën C3 Aircross', plate: 'BRANDON', note: 'Orange. Bouncy. Impossible to lose in a car park.', paint: 0xf26a1b, neon: 0xff7a1a, sw: '#f26a1b', pow: .95, grip: .98, top: .92, sound: 'petrol',
    m: { L: 4.05, W: 1.84, belt: 1.02, roof: 1.62, hood: .99, ws: .95, rf: .25, rake: .42, cp: .34, zf: 1.28, zr: -1.28, clad: true, rails: true, railCol: 0xffffff, roofCol: 0x1c1c20, soft: 1.8 } },
  voy: { name: 'Voy', car: 'MG ZS EV', plate: 'VOY', note: 'All the torque, immediately.', paint: 0xa2a8b0, neon: 0xb9c6ff, sw: '#c3c8ce', pow: 1.07, grip: .98, top: .97, sound: 'ev',
    m: { L: 4.25, W: 1.84, belt: 1.0, roof: 1.6, hood: .97, ws: .9, rf: .18, rake: .5, cp: .28, zf: 1.33, zr: -1.33, clad: true, rails: true, soft: 1.2 } },
};
export const HOUSE = { rally: { name: '7thSense', car: 'Rally car' }, cartoon: { name: 'House car', car: 'V8 muscle' }, neon: { name: 'House car', car: 'The wedge' }, note: 'Changes with the look. 7thSense livery in rally.' };
export const IDS = Object.keys(DRIVERS);
