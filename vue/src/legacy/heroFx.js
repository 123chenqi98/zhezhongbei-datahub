/* eslint-disable */
/* 阶段②从原生版 index.html 原样移植的 Hero 动效（漂浮光点 / 3D 倾斜 / 浙骁龙粒子气泡）。
   操作的 DOM 由 HomeView.vue 渲染后传入根节点；无 document 级监听，元素随视图卸载回收。 */
export function mountHeroFx(){
 const hero=document.getElementById('hero');if(!hero)return;
 const fx=hero.querySelector('.hero-fx');
 for(let i=0;i<12;i++){
  const s=document.createElement('i');
  const size=3+Math.random()*7,dur=9+Math.random()*9;
  s.style.left=(Math.random()*100).toFixed(1)+'%';
  s.style.width=s.style.height=size.toFixed(1)+'px';
  s.style.animationDuration=dur.toFixed(1)+'s';
  s.style.animationDelay=(-Math.random()*dur).toFixed(1)+'s';
  s.style.setProperty('--drift',(Math.random()*64-32).toFixed(0)+'px');
  fx.appendChild(s);
 }
 const reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(!reduce&&window.matchMedia('(pointer:fine)').matches){
  hero.addEventListener('mousemove',e=>{
   const r=hero.getBoundingClientRect();
   const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
   hero.style.setProperty('--mx',x.toFixed(3));
   hero.style.setProperty('--my',y.toFixed(3));
   hero.style.setProperty('--ry',(x*14).toFixed(2));
   hero.style.setProperty('--rx',(-y*10).toFixed(2));
  });
  const reset=()=>{['--mx','--my','--rx','--ry'].forEach(v=>hero.style.setProperty(v,0));};
  hero.addEventListener('mouseleave',reset);
 }
 const dragon=document.getElementById('heroDragon'),bubble=document.getElementById('dragonBubble'),btext=document.getElementById('dragonBubbleText');
 const TIPS=['嗨！我是浙骁龙，数据中心的守门员','找看板？左侧导航一键直达','遇到业务问题？下方找人地图按城市点亮','今日数据已就位，开工吧','聚势浙中北，一起出发','再点我一下，好运 +1','看板不会说谎，但你得先点开它'];
 let tipIdx=-1,tipTimer=null;
 const say=idx=>{
  if(idx==null){let n;do{n=Math.floor(Math.random()*TIPS.length)}while(n===tipIdx&&TIPS.length>1);idx=n;}
  tipIdx=idx;btext.textContent=TIPS[idx];
  bubble.classList.add('show');
  clearTimeout(tipTimer);tipTimer=setTimeout(()=>bubble.classList.remove('show'),3600);
 };
 const burst=(x,y)=>{
  if(reduce)return;
  const colors=['#f4c46a','#edaa47','#ffe6ab','#9fc7ac','#ffffff'];
  const hr=hero.getBoundingClientRect(),dr=dragon.getBoundingClientRect();
  const ox=(x!=null?x:dr.left+dr.width/2)-hr.left;
  const oy=(y!=null?y:dr.top+26)-hr.top;
  for(let i=0;i<14;i++){
   const p=document.createElement('span');
   p.className='dragon-spark'+(i%4===0?' star':'');
   const ang=Math.random()*Math.PI*2,dist=44+Math.random()*74;
   p.style.setProperty('--sx',ox+'px');p.style.setProperty('--sy',oy+'px');
   p.style.setProperty('--dx',(Math.cos(ang)*dist).toFixed(1)+'px');
   p.style.setProperty('--dy',(Math.sin(ang)*dist-26).toFixed(1)+'px');
   p.style.setProperty('--sc',colors[i%colors.length]);
   p.style.setProperty('--ss',(5+Math.random()*7).toFixed(1)+'px');
   hero.appendChild(p);
   p.addEventListener('animationend',()=>p.remove(),{once:true});
   setTimeout(()=>p.remove(),950);
  }
 };
 const poke=(x,y)=>{
  if(!reduce){dragon.classList.remove('dragon-pop');void dragon.offsetWidth;dragon.classList.add('dragon-pop');}
  burst(x,y);say();
 };
 dragon.addEventListener('click',e=>poke(e.clientX,e.clientY));
 dragon.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();poke();}});
 setTimeout(()=>hero.classList.add('h-done'),1800);
 if(!reduce)setTimeout(()=>{if(!sessionStorage.getItem('zzb-dragon-hi')){sessionStorage.setItem('zzb-dragon-hi','1');say(0);}},1100);
}