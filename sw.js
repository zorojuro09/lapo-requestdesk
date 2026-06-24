// Show notifications when a push message arrives
self.addEventListener('push', event => {
  let payload = {};
  if (event.data) {
    try { payload = event.data.json(); } catch (e) { payload = { title: 'Notification', body: event.data.text() }; }
  }
  const title = payload.title || 'RequestDesk';
  const options = {
    body: payload.body || '',
    icon: payload.icon || '/assets/logo.png',
    badge: payload.badge || '/assets/logo.png',
    data: payload.data || {},
    tag: payload.tag,
    renotify: payload.renotify || false,
    actions: payload.actions || []
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification clicks and route to the client window
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const requestId = event.notification?.data?.requestId;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
      if (windows.length > 0) {
        const client = windows[0];
        client.focus();
        if (requestId) {
          client.postMessage({ type: 'notification-click', requestId });
        }
        return;
      }

      return clients.openWindow(requestId ? `./?request=${requestId}` : './');
    })
  );
});

// Helper for resubscribing if subscription changes
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil((async () => {
    try{
      const resp = await fetch('/vapidPublicKey');
      const vapidPublicKey = await resp.text();
      const convertedKey = urlBase64ToUint8Array(vapidPublicKey);
      const newSub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: convertedKey });
      await fetch('/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: newSub, department: null }) });
    }catch(err){ console.error('Error during pushsubscriptionchange', err); }
  })());
});
