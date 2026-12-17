import { useEffect, useRef, useState } from 'react';

export interface PriceUpdate {
  type: 'price_update';
  itemId: number;
  shop: string;
  priceCents: number;
  regularCents: number;
  cutPct: number;
  url: string | null;
  belowTarget: boolean;
}

// Opens a WebSocket to /ws and calls onUpdate for every new price.
// If the connection drops it tries again after 1s, 2s, 4s... up to 30s.
export function useLiveUpdates(onUpdate: (update: PriceUpdate) => void) {
  const [online, setOnline] = useState(false);
  const callback = useRef(onUpdate);
  callback.current = onUpdate;

  useEffect(() => {
    let socket: WebSocket | null = null;
    let retryDelay = 1000;
    let timer: number | undefined;
    let stopped = false;

    function connect() {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      socket = new WebSocket(`${protocol}://${location.host}/ws`);

      socket.onopen = () => {
        setOnline(true);
        retryDelay = 1000;
      };
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'price_update') callback.current(message);
      };
      socket.onclose = () => {
        setOnline(false);
        if (stopped) return;
        timer = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      };
    }

    connect();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      socket?.close();
    };
  }, []);

  return online;
}
