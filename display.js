const root = document.documentElement;
const colors = document.querySelector('#colorblind');
function setColors(active) {
  root.classList.toggle('colorblind', active);
  colors.setAttribute('aria-pressed', String(active));
  colors.textContent = active ? 'Colorblind on' : 'Colorblind off';
}
try { setColors(localStorage.getItem('colorblind') === 'on'); } catch {}
colors.hidden = false;
colors.onclick = () => {
  const active = !root.classList.contains('colorblind');
  setColors(active);
  try { localStorage.setItem('colorblind', active ? 'on' : 'off'); } catch {}
};
const motion = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let enabled = !preference.matches;
try {
  if (localStorage.getItem('motion') === 'off') enabled = false;
} catch {}
function setMotion(value) {
  enabled = value;
  root.classList.toggle('moving', value);
  motion.textContent = value ? 'Motion on' : 'Motion off';
  motion.setAttribute('aria-pressed', String(value));
  if (!value) {
    document.getAnimations().forEach(animation => animation.cancel());
    root.style.removeProperty('--dx');
    root.style.removeProperty('--dy');
  }
}
setMotion(enabled);
motion.hidden = false;
motion.onclick = () => {
  setMotion(!enabled);
  try { localStorage.setItem('motion', enabled ? 'on' : 'off'); } catch {}
};
preference.onchange = e => { if (e.matches) setMotion(false); };

const scope = document.querySelector('figure');
const caption = scope.querySelector('figcaption');
const tracks = scope.querySelectorAll('.track');
let lastActivity = performance.now();
function noteActivity() {
  lastActivity = performance.now();
}
for (const event of ['pointermove','pointerdown','keydown','scroll']) {
  window.addEventListener(event, noteActivity, {passive:true});
}
function showStrength(track, automatic = false) {
  if (!automatic) noteActivity();
  caption.setAttribute('aria-live', automatic ? 'off' : 'polite');
  if (track.classList.contains('selected')) return;
  tracks.forEach(item => {
    item.classList.toggle('selected', item === track);
    item.setAttribute('aria-pressed', String(item === track));
  });
  caption.querySelector('strong').textContent = track.getAttribute('aria-label');
  caption.querySelector('div').textContent = track.dataset.proof;
  enter(caption, 5);
}
// The sweep starts at 54 degrees clockwise from north. Use each marker's
// pulse boundary for both the ring and caption so pauses cannot cause drift.
const signals = [[95,-72],[-212,136],[210,210]];
tracks.forEach((track, index) => {
  const [x,y] = signals[index];
  const degrees = Math.atan2(x,-y) * 180 / Math.PI;
  const phase = ((degrees - 54 + 360) % 360) / 360;
  track.style.setProperty('--delay', (phase - 1) * 7 + 's');
  track.addEventListener('animationiteration', event => {
    if (event.animationName !== 'pulse' || !enabled || document.hidden ||
        scope.classList.contains('idle') || performance.now() - lastActivity < 3000) return;
    showStrength(track, true);
  });
  track.setAttribute('aria-pressed','false');
  track.onfocus = track.onclick = () => showStrength(track);
  track.onpointerenter = e => {
    if (e.pointerType === 'mouse') showStrength(track);
  };
});
const hero = document.querySelector('.hero');
hero.onpointermove = e => {
  if (!enabled || e.pointerType !== 'mouse') return;
  const box = hero.getBoundingClientRect();
  root.style.setProperty('--dx', ((e.clientX-box.left)/box.width-.5)*20+'px');
  root.style.setProperty('--dy', ((e.clientY-box.top)/box.height-.5)*16+'px');
};
hero.onpointerleave = () => {
  root.style.removeProperty('--dx');
  root.style.removeProperty('--dy');
};

function enter(element, distance = 18) {
  if (!enabled || !element.animate) return;
  element.animate([
    {opacity: .28, transform: 'translateY('+distance+'px)'},
    {opacity: 1, transform: 'translateY(0)'}
  ], {duration: 490, easing: 'cubic-bezier(.18,.7,.26,1)'});
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    scope.classList.toggle('idle', !entry.isIntersecting);
  }).observe(scope);

  // Reserve enough space for the leading edge to be seen before firing.
  const panels = document.querySelectorAll('.section-prompt, article, aside, .component, #about p');
  let reveal;
  function watchPanels() {
    reveal?.disconnect();
    const inset = Math.round(Math.min(innerHeight * .19, 185));
    reveal = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) target.classList.add('visible');
      }
    }, {rootMargin: '0px 0px -' + inset + 'px 0px'});
    panels.forEach(panel => reveal.observe(panel));
  }
  watchPanels();
  root.classList.add('watching');
  window.addEventListener('resize', watchPanels);
  // Re-arm only after scrolling back above the entire panel.
  const reset = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && entry.boundingClientRect.top >= innerHeight) {
        entry.target.classList.remove('visible');
      }
    }
  });
  panels.forEach(panel => reset.observe(panel));
}
const reader = document.querySelector('.reader');
const caseStudy = reader.closest('details');
const meter = caseStudy.querySelector('.meter');
function updateMeter() {
  if (!caseStudy.open) return;
  const end = reader.scrollHeight - reader.clientHeight;
  const fraction = end <= 1 || reader.scrollTop >= end - 1 ? 1 : Math.max(0, reader.scrollTop / end);
  const blocks = Math.floor(fraction * 8);
  meter.textContent = '[' + '█'.repeat(blocks) + '░'.repeat(8 - blocks) + '] ' +
    Math.floor(fraction * 100) + '%';
}
caseStudy.addEventListener('toggle', updateMeter);
reader.addEventListener('scroll', updateMeter, {passive:true});
if ('ResizeObserver' in window) new ResizeObserver(updateMeter).observe(reader);
reader.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    caseStudy.open = false;
    caseStudy.querySelector('summary').focus({preventScroll:true});
  }
});
const stages = [
  document.querySelector('#result').textContent,
  'The meeting summary links back to kickoff. Everyone agreed that each trainee would practise in their own account.',
  'Access has come up on two calls. Training is still booked for Thursday, but nobody can sign in yet.',
  'The manager and customer move hands-on training to Monday. The weekly update links that decision to the original access requirement.'
];
const buttons = document.querySelectorAll('.steps button');
const trace = document.querySelector('#trace');
let current = 0;
trace.onclick = () => buttons[(current+1)%buttons.length].click();
buttons.forEach((button, i) => button.onclick = () => {
  current = i;
  trace.textContent = i === stages.length-1 ? 'Replay ↺' : 'Next step →';
  buttons.forEach((b,n) => {
    b.setAttribute('aria-pressed', String(b === button));
    b.classList.toggle('past', n < i);
  });
  document.querySelector('#result').textContent = stages[i];
  enter(document.querySelector('#result'), 6);
});

// Plot terrain contours under a circular instrument grid.
const ctx = document.querySelector('canvas').getContext('2d');
ctx.translate(500,500);
const tau = Math.PI * 2;
function circle(x,y,r,color,fill=false){
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
  ctx.strokeStyle = ctx.fillStyle = color;
  fill ? ctx.fill() : ctx.stroke();
}
ctx.save();
circle(0,0,430,'#528d42');
ctx.clip();
ctx.lineWidth=2;
for(let k=0;k<64;k++){
  ctx.beginPath();
  for(let j=0;j<=720;j++){
    const a=j*tau/720;
    const r=(24+k*12)*(1+.19*Math.sin(3*a+k*.033)+.09*Math.cos(5*a)+.044*Math.sin(9*a+k*.09)+.021*Math.sin(17*a));
    ctx.lineTo(95+r*Math.cos(a),-72+r*Math.sin(a));
  }
  ctx.strokeStyle=k%5 ? '#528d4288':'#97c65c';
  ctx.stroke();
}
for(let i=1;i<=4;i++) circle(0,0,i*106,'#adb7b277');
ctx.fillStyle='#adb7b288';
ctx.fillRect(-430,-1,860,2);
ctx.fillRect(-1,-430,2,860);
ctx.restore();
for(let i=0;i<180;i++){
  ctx.rotate(tau/180);
  ctx.fillStyle=i%15?'#628e56':'#c2c9c5';
  ctx.fillRect(443,0,i%15?10:29,3);
}
for(const [x,y] of signals){
  ctx.lineWidth=3;
  circle(x,y,26,'#ff4e40');
  circle(x,y,12,'#ff4e40',true);
}
ctx.font='24px monospace';
ctx.fillStyle='#adb7b2';
ctx.fillText('MFD / 01',12,42);
ctx.fillText('360°',910,970);
