/* eslint-disable */
/* 浙骁龙 AI 助理（飞书 Aily 企业工作伙伴 Web SDK 挂载，首次打开懒加载）。
   与原生 index.html mountAssistant 1:1 同构；AssistantWidget.vue 仅负责挂载/卸载。
   分级：viewer（未登记字节员工）后端不下发 channelToken，图标保留、点开显无权限提示、不初始化 Aily。 */
import { DB, canUseAssistant } from '@shared/data-store.js';

export function mountAssistant(el){
 const box=el;
 box.innerHTML=`<button type="button" class="ass-btn" id="ass-btn" aria-label="浙骁龙 AI 小助手" aria-expanded="false" aria-controls="ass-pop"><img src="assets/zhexiaolong-card.jpg" alt="浙骁龙 AI 小助手"></button>
 <div class="ass-pop ass-chat" id="ass-pop" role="dialog" aria-label="浙骁龙 AI 小助手对话面板" hidden>
  <div class="ass-chat-head"><button type="button" class="at-x" id="assClose" title="关闭" aria-label="关闭"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>
  <div class="ass-frame" id="assFrame"><div class="ass-frame-tip" id="assTip">正在接入飞书智能伙伴…</div></div>
 </div>`;
 const btn=box.querySelector('#ass-btn'),pop=box.querySelector('#ass-pop'),frame=box.querySelector('#assFrame');
 const close=()=>{pop.hidden=true;btn.setAttribute('aria-expanded','false');};
 btn.addEventListener('click',e=>{e.stopPropagation();const open=pop.hidden;pop.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(!open)return;if(!canUseAssistant()){showNoPermit();return;}startAily();});
 box.querySelector('#assClose').onclick=close;
 document.addEventListener('click',e=>{if(!pop.hidden&&!box.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});

 /* ---------- 无权限提示（viewer：入口图标保留，不初始化 Aily） ---------- */
 function showNoPermit(){
  frame.innerHTML='';
  const tip=document.createElement('div');tip.className='ass-frame-tip';
  const p=document.createElement('p');p.textContent='浙骁龙 AI 小助手仅限团队成员使用，如需开通请联系管理员';
  tip.appendChild(p);frame.appendChild(tip);
 }

 /* ---------- Aily 企业工作伙伴（Web SDK 懒加载，失败可重试） ---------- */
 let ailyInst=null, ailyLoading=false;
 function showFail(msg){
  frame.innerHTML='';
  const tip=document.createElement('div');tip.className='ass-frame-tip';
  const p=document.createElement('p');p.textContent=msg;
  const retry=document.createElement('button');retry.type='button';retry.className='ass-retry';retry.textContent='重新连接';
  retry.onclick=()=>{frame.innerHTML='';const nt=document.createElement('div');nt.className='ass-frame-tip';nt.textContent='正在接入飞书智能伙伴…';frame.appendChild(nt);startAily();};
  tip.append(p,retry);frame.appendChild(tip);
 }
 function startAily(){
  if(ailyInst||ailyLoading)return;
  if(typeof window.initAilyAgentChat!=='function'){showFail('AI 面板脚本未加载，请刷新页面重试');return;}
  ailyLoading=true;
  window.initAilyAgentChat(frame,{channelToken:DB.site.AILY_CHANNEL_TOKEN})
   .then(inst=>{ailyInst=inst||null;ailyLoading=false;const tip=frame.querySelector('.ass-frame-tip');if(tip)tip.remove();})
   .catch(()=>{ailyLoading=false;showFail('智能伙伴接入失败，请确认已登录飞书后重试');});
 }
 return ()=>{box.innerHTML='';};
}
