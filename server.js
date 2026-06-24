const express = require('express');
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;

const vapidPath = path.join(__dirname, 'vapid.json');
let vapid = { publicKey: '', privateKey: '' };
try{ vapid = JSON.parse(fs.readFileSync(vapidPath, 'utf8')); }catch(err){ console.warn('vapid.json not found or invalid. Generate VAPID keys and place in vapid.json', err); }

if(vapid.publicKey && vapid.privateKey){
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', vapid.publicKey, vapid.privateKey);
} else {
  console.warn('VAPID keys missing - push will not work until vapid.json contains keys');
}

const subsFile = path.join(__dirname, 'subscriptions.json');
function loadSubs(){ try{ const raw = fs.readFileSync(subsFile,'utf8'); return JSON.parse(raw||'[]'); }catch(e){ return []; } }
function saveSubs(subs){ try{ fs.writeFileSync(subsFile, JSON.stringify(subs, null, 2)); }catch(e){ console.error('Failed to save subscriptions', e); } }

app.use(express.static(path.join(__dirname)));

app.get('/vapidPublicKey', (req,res) => { res.type('text/plain').send(vapid.publicKey || ''); });

app.post('/subscribe', (req,res) => {
  const { subscription, department } = req.body;
  if(!subscription || !subscription.endpoint){ res.status(400).json({error:'invalid subscription'}); return; }
  let subs = loadSubs();
  const exists = subs.find(s => s.subscription.endpoint === subscription.endpoint);
  if(!exists){ subs.push({ id: Date.now(), subscription, department: department || null, createdAt: new Date().toISOString() }); saveSubs(subs); }
  else { exists.department = department || exists.department; saveSubs(subs); }
  res.json({success:true});
});

app.post('/unsubscribe', (req,res) => {
  const { endpoint } = req.body;
  if(!endpoint){ return res.status(400).json({error: 'missing endpoint'}); }
  let subs = loadSubs();
  subs = subs.filter(s => s.subscription.endpoint !== endpoint);
  saveSubs(subs);
  res.json({ success: true });
});

async function sendToSub(s, payload) {
  try{
    await webpush.sendNotification(s.subscription, JSON.stringify(payload));
    return true;
  }catch(err){
    console.error('sendNotification error', err);
    if(err.statusCode === 410 || err.statusCode === 404){ let subs = loadSubs(); subs = subs.filter(x => x.subscription.endpoint !== s.subscription.endpoint); saveSubs(subs); }
    return false;
  }
}

app.post('/notify', async (req,res) => {
  const { type, request } = req.body;
  if(!type || !request){ res.status(400).json({error:'missing type or request'}); return; }
  let targetDept = null;
  if(type === 'new') targetDept = request.to;
  else if(type === 'status') targetDept = request.from;
  const subs = loadSubs();
  const targets = targetDept ? subs.filter(s => s.department === targetDept) : subs;
  const payload = {
    title: type === 'new' ? `New request: ${request.title}` : `Update: ${request.title}`,
    body: type === 'new' ? `${request.from} → ${request.to} · ${request.priority} priority` : `${request.changedBy || request.to} updated status to ${request.newStatus}`,
    icon: '/assets/logo.png',
    badge: '/assets/logo.png',
    data: { requestId: request.id, request },
    tag: `request-${request.id}`,
    renotify: true
  };
  let sent=0;
  await Promise.all(targets.map(async s => { const ok = await sendToSub(s, payload); if(ok) sent++; }));
  res.json({success:true, sent});
});

app.get('/subscriptions', (req,res) => { res.json(loadSubs()); });

app.listen(PORT, () => { console.log(`Push server listening on ${PORT}`); });
