const express = require('express');
const bodyParser = require('body-parser');
const http = require('http');
const cors = require('cors');
const { setupWebSocket } = require('./utils/websocket');

const locationRoutes = require('./routes/locationRoutes');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(bodyParser.json());

// Routes
app.use(locationRoutes);

// WebSocket
setupWebSocket(server);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Sunucu ${PORT} portunda çalışıyor.`);
});
