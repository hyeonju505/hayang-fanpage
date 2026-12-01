module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({live:null});
  }
  try {
    const response = await fetch('https://live.sooplive.com/afreeca/player_live_api.php', {
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json','Referer':'https://play.sooplive.com/'},
      body:new URLSearchParams({bid:'ttoi2e'}),
      signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) throw Error('Upstream unavailable');
    const {CHANNEL:c} = await response.json();
    if (!c || ![0,1,'0','1'].includes(c.RESULT)) throw Error('Unknown status');
    const code = Number(c.RESULT);
    const hasBroadcast = /^\d+$/.test(String(c.BNO ?? '')) && Number(c.BNO)>0;
    if ((code===1 && !hasBroadcast) || (code===0 && hasBroadcast)) throw Error('Ambiguous status');
    res.setHeader('Cache-Control','public, s-maxage=45');
    return res.status(200).json({live:code===1,checkedAt:new Date().toISOString()});
  } catch {
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({live:null});
  }
};
