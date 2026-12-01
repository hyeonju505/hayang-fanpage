const ID = 'ttoi2e';
const STATION = `https://www.sooplive.com/station/${ID}`;
const HOSTS = ['https://api-channel.sooplive.com','https://api-channel.sooplive.co.kr'];
const boardName = p => String(p?.display?.bbsName ?? p?.bbsName ?? p?.bbs_name ?? p?.name ?? '');
const boardNo = p => String(p?.bbsNo ?? p?.bbs_no ?? p?.display?.bbsNo ?? '');
const isNotice = s => /공지|notice/i.test(s);
const isBroadcast = s => /방송\s*공지|방송\s*안내/i.test(s);
const validBoard = s => /^\d{1,20}$/.test(s);
function boardList(data) {
  if(!Array.isArray(data?.board)) throw Error('Unexpected menu response');
  const result = new Map();
  for(const b of data.board){const id=boardNo(b),name=boardName(b);if(validBoard(id)&&isBroadcast(name)) result.set(id,{id,name});}
  return [...result.values()].slice(0,4);
}
function boardData(data){if(!Array.isArray(data?.contents))throw Error('Unexpected board response');return data;}
async function request(path,params,parse){
  for(const host of HOSTS){
    try{
      const url=new URL(`${host}/v1.1/channel/${ID}/${path}`);
      if(params)url.search=new URLSearchParams(params).toString();
      const r=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(2200),redirect:'error'});
      if(!r.ok)throw Error('Upstream unavailable');
      return parse(await r.json());
    }catch{}
  }
  throw Error('SOOP unavailable');
}
const getPosts = bbsNo => request('board',{perPage:'30',startDate:'',endDate:'',field:'title,contents,user_nick,user_id,hashtags',keyword:'',type:'all',orderBy:'reg_date',page:'1',bbsNo},boardData);
function collect(data,results,board=null){
  function add(p,pinned){
    if(!p||String(p.userId??p.user_id).toLowerCase()!==ID) return;
    const id=String(p.titleNo??p.title_no),title=p.titleName??p.title_name;
    if(!/^\d+$/.test(id)||typeof title!=='string'||!title.trim())return;
    const name=boardName(p),no=boardNo(p);
    if(!pinned){
      if(board){
        if(no&&no!==board.id)return;
        if(!no&&name&&!isBroadcast(name))return;
      }else if(!isNotice(name))return;
    }
    const label = board && !pinned ? board.name : (name && isNotice(name)?name:'SOOP 공지사항');
    const rawDate=String(p.regDate??p.reg_date??p.display?.regDate??'');
    const date=rawDate.match(/^\d{4}[-./]\d{2}[-./]\d{2}/)?.[0].replace(/[./]/g,'-')||'';
    const prev=results.get(id);
    results.set(id,{id,title:title.trim().slice(0,300),date:date||prev?.date||'',pinned:!!(pinned||prev?.pinned),board:isBroadcast(label)?'방송 공지':(prev?.board==='방송 공지'?'방송 공지':'SOOP 공지사항'),url:`${STATION}/post/${id}`});
  }
  (Array.isArray(data.noticeData)?data.noticeData:[]).forEach(p=>add(p,true));
  data.contents.forEach(p=>add(p,false));
}
module.exports=async function handler(req,res){
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false});}
  try{
    const [global,menu]=await Promise.allSettled([getPosts(''),request('menu',null,boardList)]);
    const results=new Map();
    if(global.status==='fulfilled')collect(global.value,results);
    const boards=menu.status==='fulfilled'?menu.value:[];
    const targeted=await Promise.allSettled(boards.map(b=>getPosts(b.id)));
    targeted.forEach((r,i)=>{if(r.status==='fulfilled')collect(r.value,results,boards[i]);});
    if(global.status!=='fulfilled'&&!targeted.some(r=>r.status==='fulfilled'))throw Error('No available feed');
    const partial=global.status!=='fulfilled'||!boards.length||targeted.some(r=>r.status!=='fulfilled');
    const notices=[...results.values()].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.date.localeCompare(a.date)||b.id.length-a.id.length||b.id.localeCompare(a.id)).slice(0,30);
    res.setHeader('Cache-Control',partial?'public, s-maxage=60':'public, s-maxage=300, stale-while-revalidate=60');
    return res.status(200).json({ok:true,notices,partial,checkedAt:new Date().toISOString()});
  }catch{
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({ok:false,message:'SOOP 공지사항을 불러올 수 없습니다.'});
  }
};
