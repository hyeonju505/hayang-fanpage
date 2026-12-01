const { timingSafeEqual, randomBytes } = require('node:crypto');
const CALLBACK = 'https://hayang-fanpage.vercel.app/api/soop/callback';
const SCOPE = 'broad_access_chatinfo';
const COOKIE = 'hayang_soop_test';
const escape = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const same = (a,b) => typeof a === 'string' && typeof b === 'string' && a.length === 64 && b.length === 64 && timingSafeEqual(Buffer.from(a),Buffer.from(b));
const nonceOK = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const codeOK = v => typeof v === 'string' && v.length > 0 && v.length <= 2048 && !/[\x00-\x1f\x7f]/.test(v);
function page(res, status, title, message, extra='') {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(status).send(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SOOP 인증 테스트</title><style>body{margin:0;padding:24px;background:#eef6ff;color:#34567b;font:16px/1.7 system-ui,sans-serif}main{max-width:560px;margin:8vh auto;background:white;border:1px solid #c8dcf4;border-radius:22px;padding:28px;box-shadow:0 12px 35px #aec7e744}h1{font-size:26px;line-height:1.4}a,button{display:inline-block;margin:10px 8px 0 0;padding:10px 18px;border:1px solid #b2cbed;border-radius:12px;background:#e1edff;color:#315b8a;text-decoration:none;font:inherit;cursor:pointer}small{display:block;color:#647d99;margin-top:18px}</style><main><small>HAYANG FANPAGE · SOOP TEST</small><h1>${escape(title)}</h1><p>${escape(message)}</p>${extra}<small>토큰과 인증 키는 화면에 표시하거나 데이터베이스에 저장하지 않습니다.</small><a href="/api/soop/test">다시 테스트</a><a href="/">홈으로</a></main></html>`);
}
function clear(res) { res.setHeader('Set-Cookie', [ `${COOKIE}=; Path=/api/soop; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, 'hayang_soop_live=; Path=/api/soop; Max-Age=0; HttpOnly; Secure; SameSite=Lax' ]); }
function fields(req) {
  if (typeof req.body === 'string') return Object.fromEntries(new URLSearchParams(req.body));
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) return req.body;
  return {};
}

function livePage(res, id, accessToken) {
  const nonce = randomBytes(24).toString('base64');
  const js = v => JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-${nonce}' https://static.sooplive.com; style-src 'unsafe-inline'; connect-src https://*.sooplive.com wss://*.sooplive.com https://*.afreecatv.com wss://*.afreecatv.com; img-src data: https://*.sooplive.com https://*.afreecatv.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
  return res.status(200).send(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>하양 · SOOP 수신 테스트</title><style>body{margin:0;background:linear-gradient(130deg,#eaf5ff,#f7f0ff);color:#34567b;font:16px/1.6 system-ui,sans-serif;padding:24px}main{max-width:650px;margin:5vh auto;padding:28px;background:#fff;border:1px solid #c8dcf4;border-radius:22px;box-shadow:0 12px 35px #aec7e744}h1{font-size:27px}h2{font-size:19px}small{color:#647d99}.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:20px 0}.stat{padding:16px;border:1px solid #c8dcf4;background:#f0f7ff;border-radius:15px}.num{font-size:30px;font-weight:700;display:block}button,a{display:inline-block;margin:8px 8px 0 0;padding:10px 16px;border:1px solid #b2cbed;border-radius:12px;background:#e1edff;color:#315b8a;text-decoration:none;font:inherit;cursor:pointer}button:disabled{opacity:.5;cursor:default}#status,#last{padding:12px;background:#f0f7ff;border-radius:10px;overflow-wrap:anywhere}</style><main><small>HAYANG FANPAGE · SOOP LIVE TEST</small><h1>채팅 · 별풍선 수신 테스트</h1><p>인증한 계정의 본인 방송만 연결할 수 있습니다. 방송 중 이 화면에서 연결하세요.</p><p id="status" role="status">SDK 로딩 중</p><button id="start" disabled>방송 연결</button><button id="stop" disabled>연결 해제</button><div class="stats"><div class="stat">채팅 메시지<span class="num" id="chat">0</span></div><div class="stat">별풍선 수신 합계<span class="num" id="balloons">0</span></div><div class="stat">별풍선 이벤트<span class="num" id="events">0</span></div><div class="stat">다른 방송 / VOD 제외<span class="num" id="ignored">0</span></div></div><h2>최근 별풍선 이벤트</h2><p id="last">아직 수신 없음</p><small>수신 확인용입니다. 채팅 본문, 후원 기록 및 토큰을 팬페이지 DB에 저장하지 않으며, 플단·빙고에 반영하지 않습니다. 중복 이벤트 판별은 아직 적용하지 않았습니다.</small><br><a href="/api/soop/test?mode=live">다시 인증</a><a href="/">홈으로</a></main><script nonce="${nonce}">history.replaceState(null,'','/api/soop/callback');</script><script src="https://static.sooplive.com/build/chat-sdk/sooplive-chat-sdk.js" nonce="${nonce}"></script><script nonce="${nonce}">(()=>{
  'use strict';
  const clientId=${js(id)};
  let token=${js(accessToken)};
  const $=id=>document.getElementById(id), status=t=>{$('status').textContent=t};
  let sdk=null, active=false, attempted=false, chats=0, balloons=0, events=0, ignored=0;
  const show=(id,v)=>{$(id).textContent=v.toLocaleString('ko-KR')};
  if (!window.SOOP || typeof window.SOOP.ChatSDK!=='function') {token='';status('SDK 로딩 실패 · 브라우저 차단 여부 확인 후 다시 인증하세요.');return;}
  status('토큰 발급 완료 · 방송 연결 버튼을 눌러 주세요.'); $('start').disabled=false;
  $('start').addEventListener('click',async()=>{
    if(attempted)return; attempted=true;$('start').disabled=true; status('방송 연결 중…');
    try {
      sdk=new window.SOOP.ChatSDK(clientId);
      await sdk.init(); await sdk.setAuth(token); token='';
      sdk.handleMessageReceived((action,message)=>{
        if(!active)return;
        if(action==='MESSAGE'){show('chat',++chats);return;}
        if(action!=='BALLOON_GIFTED'||!message||typeof message!=='object')return;
        if(message.bjId!=='ttoi2e'||message.fromVod!==false){show('ignored',++ignored);return;}
        if(!Number.isSafeInteger(message.count)||message.count<=0)return;
        if(!Number.isSafeInteger(balloons+message.count))return;
        show('events',++events);balloons+=message.count;show('balloons',balloons);
        $('last').textContent=String(message.userNickname??'닉네임 없음')+' · '+message.count.toLocaleString('ko-KR')+'개';
      });
      if(typeof sdk.handleChatClosed==='function') sdk.handleChatClosed(()=>{active=false;$('stop').disabled=true;status('연결 종료 · 다시 인증하여 연결할 수 있습니다.');});
      if(typeof sdk.handleError==='function') sdk.handleError(()=>{status('SDK 오류 발생 · 연결 상태 확인이 필요합니다.');});
      active=true;await sdk.connect();if(active){$('stop').disabled=false;status('연결 요청 성공 · 채팅 또는 후원 이벤트 수신 대기');}
    }catch{active=false;token='';status('방송 연결 실패 · 본인 계정 및 방송 중인지 확인하세요.');$('stop').disabled=true;try{await sdk?.disconnect()}catch{}}
  });
  $('stop').addEventListener('click',async()=>{active=false;$('stop').disabled=true;try{await sdk?.disconnect();status('연결 해제 완료 · 다시 연결하려면 다시 인증하세요.')}catch{status('연결 해제 요청 오류 · 창을 닫으세요.')}});
  window.addEventListener('pagehide',()=>{active=false;token='';try{sdk?.disconnect()}catch{}});
})();</script></html>`);
}

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  const cookie = (req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  if (!nonceOK(cookie)) return page(res,400,'테스트 세션 없음','다시 테스트 버튼을 눌러 같은 브라우저에서 인증을 시작해 주세요.');
  const liveCookie = (req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith('hayang_soop_live='))?.slice('hayang_soop_live='.length);
  const live = nonceOK(liveCookie) && same(cookie,liveCookie);
  let code;
  let stateVerified = false;
  if (req.method === 'GET') {
    const q = req.query || {};
    if (q.error || !codeOK(q.code)) { clear(res); return page(res,400,'인증 코드 미발급','SOOP 인증이 취소되었거나 권한이 허용되지 않았을 수 있습니다.'); }
    code = q.code;
    if (q.state !== undefined && (!nonceOK(q.state) || !same(cookie,q.state))) { clear(res); return page(res,400,'인증 상태 불일치','안전을 위해 토큰을 요청하지 않았습니다. 다시 시작하세요.'); }
    stateVerified = nonceOK(q.state) && same(cookie,q.state);
    if (!stateVerified && live) { clear(res); return page(res,403,'실시간 테스트 중단','state 검증이 필요합니다. 실시간 테스트를 다시 시작하세요.'); }
    if (!stateVerified) {
      // SOOP state echo is not confirmed by its available docs. No account linking;
      // only a user-confirmed, non-persistent diagnostic exchange is allowed.
      const form = `<form method="post" action="/api/soop/callback"><input type="hidden" name="code" value="${escape(code)}"><input type="hidden" name="csrf" value="${cookie}"><button type="submit">토큰 발급 테스트 계속</button></form>`;
      return page(res,200,'인증 코드 발급 완료','SOOP이 state 값을 반환하지 않았습니다. 이 단계는 실제 계정 연결이 아닌 토큰 발급 확인만 진행합니다. 직접 시작한 인증이라면 아래 버튼을 누르세요.',form);
    }
  } else {
    if (live) { clear(res); return page(res,403,'실시간 테스트 중단','실시간 테스트에는 state 검증이 필요합니다.'); }
    const p = fields(req);
    if (req.headers.origin !== 'https://hayang-fanpage.vercel.app' || !nonceOK(p.csrf) || !same(cookie,p.csrf) || !codeOK(p.code)) { clear(res); return page(res,403,'테스트 요청 거부','같은 사이트에서 다시 인증을 시작하세요.'); }
    code = p.code;
  }
  clear(res);
  const id = process.env.SOOP_CLIENT_ID, secret = process.env.SOOP_CLIENT_SECRET;
  if (!id || !secret || process.env.SOOP_REDIRECT_URI !== CALLBACK) return page(res,503,'환경변수 확인 필요','Vercel 환경변수와 콜백 주소를 확인하세요.');
  try {
    const r = await fetch('https://openapi.sooplive.com/auth/token', {
      method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
      body:new URLSearchParams({grant_type:'authorization_code',client_id:id,client_secret:secret,code,redirect_uri:CALLBACK}),
      redirect:'error', signal:AbortSignal.timeout(8000)
    });
    const data = await r.json().catch(()=>null);
    if (!r.ok || typeof data?.access_token !== 'string' || !data.access_token) return page(res,502,'토큰 발급 실패',`SOOP HTTP ${r.status}. 인증 설정, 권한 승인 상태 또는 인증 코드 유효기간을 확인해야 합니다.`);
    const scopes = Array.isArray(data.scope) ? data.scope : typeof data.scope==='string' ? data.scope.split(/[\s,]+/) : null;
    const scopeText = scopes ? (scopes.includes(SCOPE)?'응답에 채팅 Scope가 포함되어 있습니다.':'응답에 요청한 채팅 Scope가 확인되지 않습니다.') : '응답에 Scope 목록이 없어 실제 채팅 권한은 SDK 연결로 확인해야 합니다.';
    if (live && stateVerified) {
      if (scopes && !scopes.includes(SCOPE)) return page(res,403,'채팅 권한 없음','요청한 채팅 Scope가 응답에 없습니다.');
      return livePage(res,id,data.access_token);
    }
    // Never return, log, or store token material in the original auth-only mode.
    return page(res,200,'SOOP 토큰 발급 성공',`${scopeText} ${stateVerified?'인증 상태 검증 완료.':'state 미반환: 실제 로그인 연결 전 별도 안전한 인증 규격 확인 필요.'} 실제 채팅 및 후원 수신은 아직 테스트하지 않았습니다.`);
  } catch { return page(res,502,'SOOP 서버 요청 실패','일시적인 통신 문제 또는 API 응답 형식 문제일 수 있습니다. 다시 테스트해 주세요.'); }
};
