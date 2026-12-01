const { randomBytes } = require('node:crypto');
const CALLBACK = 'https://hayang-fanpage.vercel.app/api/soop/callback';
const SCOPE = 'broad_access_chatinfo';
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') return res.status(405).end();
  const id = process.env.SOOP_CLIENT_ID;
  if (!id || !process.env.SOOP_CLIENT_SECRET || process.env.SOOP_REDIRECT_URI !== CALLBACK) {
    return res.status(503).send('SOOP 환경변수 3개 및 콜백 주소를 확인하세요.');
  }
  const nonce = randomBytes(32).toString('hex');
  const live = req.query?.mode === 'live';
  res.setHeader('Set-Cookie', [`hayang_soop_test=${nonce}; Path=/api/soop; Max-Age=600; HttpOnly; Secure; SameSite=Lax`, `hayang_soop_live=${live ? nonce : ''}; Path=/api/soop; Max-Age=${live ? 600 : 0}; HttpOnly; Secure; SameSite=Lax`]);
  const url = new URL('https://openapi.sooplive.com/auth/code');
  url.search = new URLSearchParams({client_id:id, scope:SCOPE, state:nonce}).toString();
  return res.redirect(302, url.href);
};
