const stages = [
  document.querySelector('#result').textContent,
  'Check the project plan. Training starts Thursday and every attendee needs an approved account. Who can confirm access?',
  'Ask the security lead for a decision by Wednesday. If approval slips, arrange a walkthrough using a demo account.'
];
const buttons = document.querySelectorAll('.steps button');
buttons.forEach((button, i) => button.onclick = () => {
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  document.querySelector('#result').textContent = stages[i];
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
for(let i=0;i<110;i++){
  ctx.rotate(-.006);
  ctx.fillStyle='rgba(151,198,92,'+i/460+')';
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,430,0,.007);ctx.fill();
}
ctx.fillStyle='#97c65c';
ctx.fillRect(0,0,430,3);
ctx.restore();
for(let i=0;i<180;i++){
  ctx.rotate(tau/180);
  ctx.fillStyle=i%15?'#628e56':'#c2c9c5';
  ctx.fillRect(443,0,i%15?10:29,3);
}
for(const [x,y] of [[95,-72],[-212,136],[210,210]]){
  ctx.lineWidth=3;
  circle(x,y,26,'#ff4e40');
  circle(x,y,12,'#ff4e40',true);
}
ctx.font='24px monospace';
ctx.fillStyle='#adb7b2';
ctx.fillText('MFD / 01',12,42);
ctx.fillText('360°',910,970);
