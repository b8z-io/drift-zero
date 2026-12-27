// Who drives what. pow/grip/top are multipliers on the house car; m is the body shape in metres.
export const DRIVERS = {
  andy: { name: 'Andy', car: 'Mercedes EQC', plate: 'ANDY', note: 'Two and a half tonnes of silent menace.', paint: 0x101114, neon: 0xe8f4ff, pow: 1.1, grip: 1.02, top: 1.04, sound: 'ev',
    m: { L: 4.5, W: 1.9, belt: 1.0, roof: 1.55, hood: .96, ws: .95, rf: .2, rake: .75, cp: .34, zf: 1.4, zr: -1.4, tail: 'bar', slim: true, soft: 1.1 } },
  tim: { name: 'Tim', car: 'Renault Scenic', plate: 'TIM', note: 'Passed its MOT. Nobody knows how.', paint: 0x6a6f73, neon: 0x9aa4ad, pow: .88, grip: .93, top: .84, sound: 'diesel', smoke: true, wobble: .012,
    m: { L: 4.2, W: 1.84, belt: .98, roof: 1.66, hood: .94, ws: 1.25, rf: .35, rake: .4, cp: .22, zf: 1.36, zr: -1.3, tail: 'tall', soft: 1.7 } },
  david: { name: 'David', car: 'Mazda CX-3', plate: 'DAVID', note: 'Small, blue, keen to change direction.', paint: 0x1f56b8, neon: 0x2f7bff, pow: 1, grip: 1.06, top: .96, sound: 'petrol',
    m: { L: 4.15, W: 1.82, belt: 1.0, roof: 1.48, hood: .93, ws: .82, rf: .05, rake: .7, cp: .3, cpCol: 0x15161a, zf: 1.32, zr: -1.3, clad: true, slim: true } },
  brandon: { name: 'Brandon', car: 'Citroën C3 Aircross', plate: 'BRANDON', note: 'Orange. Bouncy. Impossible to lose in a car park.', paint: 0xf26a1b, neon: 0xff7a1a, pow: .95, grip: .98, top: .92, sound: 'petrol',
    m: { L: 4.05, W: 1.84, belt: 1.02, roof: 1.62, hood: .99, ws: .95, rf: .25, rake: .42, cp: .34, zf: 1.28, zr: -1.28, clad: true, rails: true, railCol: 0xffffff, roofCol: 0x1c1c20, soft: 1.8 } },
  voy: { name: 'Voy', car: 'MG ZS EV', plate: 'VOY', note: 'All the torque, immediately.', paint: 0xa2a8b0, neon: 0xb9c6ff, pow: 1.07, grip: .98, top: .97, sound: 'ev',
    m: { L: 4.25, W: 1.84, belt: 1.0, roof: 1.6, hood: .97, ws: .9, rf: .18, rake: .5, cp: .28, zf: 1.33, zr: -1.33, clad: true, rails: true, soft: 1.2 } },
  andyk: { name: 'Andy K', car: 'Honda Civic', plate: 'ANDY K', note: 'Drives fine. Can’t park.', paint: 0x1e6fd0, neon: 0x3fa0ff, pow: 1.05, grip: 1.03, top: 1.02, sound: 'petrol', parks: 'badly',
    m: { L: 4.35, W: 1.84, belt: .94, roof: 1.42, hood: .86, ws: .98, rf: .1, rake: .85, cp: .26, zf: 1.36, zr: -1.36, slim: true, soft: .9 } },
  dan: { name: 'Dan', car: 'VW ID.4', plate: 'DAN', note: 'Dad wagon. Roof box, snacks, no swearing.', paint: 0x121316, neon: 0xd6dcff, pow: 1.04, grip: .98, top: .95, sound: 'ev',
    m: { L: 4.45, W: 1.88, belt: 1.0, roof: 1.6, hood: .97, ws: 1.02, rf: .3, rake: .55, cp: .32, zf: 1.4, zr: -1.4, tail: 'bar', clad: true, rails: true, soft: 1.5 } },
  gabriel: { name: 'Gabriel', car: 'Renault Clio', plate: 'GABRIEL', note: 'Mk4, concours condition. Do not touch the paint.', paint: 0x878d95, neon: 0xffffff, pow: .96, grip: 1.05, top: .94, sound: 'petrol', shine: true, bust: 'THAT WON’T POLISH OUT',
    m: { L: 3.95, W: 1.78, belt: .95, roof: 1.43, hood: .88, ws: .86, rf: .12, rake: .5, cp: .3, zf: 1.24, zr: -1.24 } },
  anton: { name: 'Anton', car: 'Hyundai Ioniq 5', plate: 'ANTON', note: 'Square, electric and entirely tartan.', paint: 0xb3161c, neon: 0xff3b3b, pow: 1.09, grip: 1.01, top: 1, sound: 'ev', tartan: true,
    m: { L: 4.45, W: 1.9, belt: .98, roof: 1.55, hood: .93, ws: 1.05, rf: .32, rake: .55, cp: .4, zf: 1.42, zr: -1.42, tail: 'pixel', slim: true } },
  jack: { name: 'Jack', car: 'Audi Q5', plate: 'JACK', note: 'Soccer mom edition. Half-time oranges in the boot.', paint: 0x14234f, neon: 0x5470ff, pow: 1.03, grip: 1.01, top: 1.01, sound: 'petrol',
    m: { L: 4.5, W: 1.9, belt: 1.03, roof: 1.62, hood: 1.0, ws: .92, rf: .22, rake: .55, cp: .32, zf: 1.4, zr: -1.4, rails: true, slim: true, soft: 1.4 } },
  luke: { name: 'Luke', car: 'Ford Fiesta ST', plate: 'LUKE', note: 'ST3. Loud, low, probably outside McDonald’s.', paint: 0x35393f, neon: 0x9dff3f, pow: 1.07, grip: 1.05, top: .99, sound: 'rally', glow: 0x2a6bff,
    m: { L: 3.95, W: 1.8, belt: .9, roof: 1.36, hood: .84, ws: .88, rf: .1, rake: .5, cp: .3, zf: 1.24, zr: -1.24, soft: .6 } },
};
export const HOUSE = { rally: { name: '7thSense', car: 'Rally car' }, cartoon: { name: 'House car', car: 'V8 muscle' }, neon: { name: 'House car', car: 'The wedge' }, note: 'Changes with the look. 7thSense livery in rally.' };
export const IDS = Object.keys(DRIVERS);
export const parked = n => IDS[n % IDS.length]; // whose car is parked in slot n
