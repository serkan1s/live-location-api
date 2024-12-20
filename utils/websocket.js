const WebSocket = require('ws');
const userConnections = new Map();
const subscriptions = new Map();
const globalSubscribers = new Set();

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (ws) => {
    console.log('Yeni bir WebSocket kullanıcısı bağlandı.');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);


        if (data.type === 'register' && data.user_id) {
          userConnections.set(data.user_id, ws);
          console.log(`User ${data.user_id} kaydedildi.`);
        }


        if (data.type === 'subscribe' && data.subscriber_id && data.target_user_id) {
          subscriptions.set(data.subscriber_id, data.target_user_id);
          console.log(`User ${data.subscriber_id}, User ${data.target_user_id} konumunu dinliyor.`);
        }


        if (data.type === 'global_subscribe' && data.user_id) {
          globalSubscribers.add(data.user_id);
          console.log(`User ${data.user_id}, tüm konum güncellemelerini dinliyor.`);
        }

      } catch (err) {
        console.error('Geçersiz mesaj formatı:', message);
      }
    });

    ws.on('close', () => {

      for (const [subscriber_id, client] of userConnections.entries()) {
        if (client === ws) {
          userConnections.delete(subscriber_id);
          globalSubscribers.delete(subscriber_id);
          console.log(`User ${subscriber_id} bağlantısı kapandı.`);
          break;
        }
      }
    });
  });

  return userConnections;
}


function sendLocationUpdate(user_id, newLocation) {
  console.log(`Konum güncellemesi: ${user_id} -> ${JSON.stringify(newLocation)}`);


  for (const [subscriber_id, target_user_id] of subscriptions.entries()) {
    if (target_user_id === user_id) {
      const wsClient = userConnections.get(subscriber_id);

      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(
          JSON.stringify({
            type: 'location-update',
            payload: newLocation,
          })
        );
        console.log(`User ${user_id}'nin konumu, ${subscriber_id} kullanıcısına gönderildi.`);
      } else {
        console.error(`WebSocket bağlantısı kapalı: ${subscriber_id}`);
      }
    }
  }


  for (const globalSubscriber of globalSubscribers) {
    const wsClient = userConnections.get(globalSubscriber);

    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      wsClient.send(
        JSON.stringify({
          type: 'global-location-update',
          user_id: user_id,
          payload: newLocation,
        })
      );
      console.log(`User ${user_id}'nin konumu, global abone ${globalSubscriber} kullanıcısına gönderildi.`);
    } else {
      console.error(`WebSocket bağlantısı kapalı: ${globalSubscriber}`);
    }
  }
}

module.exports = { setupWebSocket, sendLocationUpdate, userConnections, subscriptions, globalSubscribers };
