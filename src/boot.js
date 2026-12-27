// Catch failed imports as well as GPU creation errors; do not leave a permanent loading screen.
const load = document.getElementById('load');
const fail = error => {
  console.error('Drift Zero could not start:', error);
  document.body.classList.remove('ready');
  load.replaceChildren();
  const box = document.createElement('div'), title = document.createElement('h2'), p = document.createElement('p'), retry = document.createElement('button');
  title.textContent = 'The engine wouldn’t start';
  p.textContent = /webgl|context|gpu/i.test(String(error)) ? 'This browser could not start WebGL graphics. Try enabling hardware acceleration or opening the game in another browser.' : 'Some game files could not load. Check your connection, then try again.';
  retry.textContent = 'Try again'; retry.onclick = () => location.reload();
  box.append(title, p, retry); load.append(box); load.setAttribute('role', 'alert'); load.classList.add('failed');
};
import('./main.js').catch(fail);
document.getElementById('game').addEventListener('webglcontextlost', e => { e.preventDefault(); fail(new Error('WebGL graphics context lost')); });
