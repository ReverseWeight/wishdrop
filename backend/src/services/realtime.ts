import type { Server } from 'node:http';
import { parseCookie } from 'cookie';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from '../config.js';
import { verifyAccessToken } from './tokens.js';

const socketsByUser = new Map<number, Set<WebSocket>>();

// WebSocket on the same HTTP server, path /ws. The browser sends our cookies with the
// upgrade request, so we can check the session like in a normal API call.
export function attachWebSocket(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '', 'http://localhost');
    const cookies = parseCookie(req.headers.cookie ?? '');
    const userId = cookies.access_token ? verifyAccessToken(cookies.access_token) : null;
    // Checking Origin stops other websites from opening a socket with the user's cookies.
    const originOk = !req.headers.origin || allowedOrigins().includes(req.headers.origin);

    if (url.pathname !== '/ws' || !userId || !originOk) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      if (!socketsByUser.has(userId)) socketsByUser.set(userId, new Set());
      socketsByUser.get(userId)!.add(ws);
      ws.on('close', () => socketsByUser.get(userId)?.delete(ws));
    });
  });
}

function allowedOrigins() {
  return [config.frontendOrigin, `http://localhost:${config.port}`];
}

export function sendToUser(userId: number, message: object) {
  const sockets = socketsByUser.get(userId);
  if (!sockets) return;
  const data = JSON.stringify(message);
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) ws.send(data);
  }
}
