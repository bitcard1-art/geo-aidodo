/* AIDODO AI 유입 비콘 v1 — 익명·무개인정보 · 쿠키 없음 · 외부 의존성 0 */
!function(){try{var n=navigator,d=document,w=window;if(n.doNotTrack==="1"||w.doNotTrack==="1"||n.msDoNotTrack==="1")return;var cs=d.currentScript,slug=cs&&cs.getAttribute("data-slug")||"unknown",url=cs&&cs.getAttribute("data-endpoint")||"https://api.aidodo.kr/v1/geo/beacon",own=(location.hostname||"").toLowerCase(),host="",utm="";
try{host=new URL(d.referrer||"").hostname.toLowerCase()}catch(e){}
try{utm=(new URLSearchParams(location.search).get("utm_source")||"").toLowerCase()}catch(e){}
function H(h){return!h?"":/(^|\.)(chatgpt\.com|openai\.com)$/.test(h)?"chatgpt":/(^|\.)(claude\.ai|anthropic\.com)$/.test(h)?"claude":h==="gemini.google.com"||h==="bard.google.com"?"gemini":/(^|\.)perplexity\.ai$/.test(h)?"perplexity":h==="copilot.microsoft.com"||".copilot.microsoft.com"===h.slice(-22)?"copilot":/(^|\.)google\./.test(h)?"google":/(^|\.)naver\./.test(h)?"naver":/(^|\.)(daum|kakao)\./.test(h)?"kakao":""}
function U(u){return!u?"":/chatgpt|openai/.test(u)?"chatgpt":/claude|anthropic/.test(u)?"claude":/gemini|bard/.test(u)?"gemini":/perplexity/.test(u)?"perplexity":/copilot/.test(u)?"copilot":/google/.test(u)?"google":/naver/.test(u)?"naver":/kakao|daum/.test(u)?"kakao":u==="direct"?"direct":""}
var src=U(utm);src||(src=!host||host===own||host==="www."+own?"direct":H(host)||"other");
var body=JSON.stringify({slug:String(slug).slice(0,60),source:src,lang:String(d.documentElement.lang||"ko").slice(0,8),path:String(location.pathname||"/").slice(0,200),referrer_host:host.slice(0,120),ts:(new Date).toISOString()}),ok=0;
try{n.sendBeacon&&(ok=n.sendBeacon(url,new Blob([body],{type:"text/plain;charset=UTF-8"})))}catch(e){}
if(!ok&&"function"==typeof fetch)try{fetch(url,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:body,keepalive:!0}).catch(function(){})}catch(e){}
}catch(e){}}();
