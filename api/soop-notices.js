const ID = 'ttoi2e';
const STATION = `https://www.sooplive.com/station/${ID}`;
function normalize(data) {
  if (!data || !Array.isArray(data.contents)) throw new Error('Unexpected board response');
  const pinned = Array.isArray(data.noticeData) ? data.noticeData : [];
  const notices = new Map();
  function add(p, fixed) {
    if (!p || String(p.userId).toLowerCase() !== ID || !/^\d+$/.test(String(p.titleNo)) || typeof p.titleName !== 'string' || !p.titleName.trim()) return;
    const board = String(p.display?.bbsName ?? p.bbsName ?? '');
    if (!fixed && !/공지|notice/i.test(board)) return;
    const id = String(p.titleNo);
    const rawDate = String(p.regDate ?? p.reg_date ?? p.display?.regDate ?? '');
    const date = rawDate.match(/^\d{4}[-./]\d{2}[-./]\d{2}/)?.[0].replace(/[./]/g,'-') || '';
    if (!notices.has(id)) notices.set(id,{id,title:p.titleName.trim().slice(0,300),date,pinned:fixed,url:`${STATION}/post/${id}`});
  }
  pinned.forEach(p=>add(p,true));
  data.contents.forEach(p=>add(p,false));
  return [...notices.values()].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.date.localeCompare(a.date)||b.id.length-a.id.length||b.id.localeCompare(a.id)).slice(0,30);
}
module.exports = async function handler(req,res) {
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false});}
  try {
    const url = new URL(`https://api-channel.sooplive.com/v1.1/channel/${ID}/board`);
    url.search = new URLSearchParams({perPage:'30',startDate:'',endDate:'',field:'title,contents,user_nick,user_id,hashtags',keyword:'',type:'all',orderBy:'reg_date',page:'1',bbsNo:''}).toString();
    const upstream = await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000),redirect:'error'});
    if(!upstream.ok)throw new Error('Upstream unavailable');
    const notices=normalize(await upstream.json());
    res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=60');
    return res.status(200).json({ok:true,notices,checkedAt:new Date().toISOString()});
  }catch{
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({ok:false,message:'SOOP 공지사항을 불러올 수 없습니다.'});
  }
};
