import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';
import { formatEuro } from '../lib/money';
import type { PricePoint, WishlistItem } from '../lib/types';

const dayFormat = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });

export default function PriceChart({ item }: { item: WishlistItem }) {
  const [points, setPoints] = useState<PricePoint[]>([]);

  // Reload when another game is selected, the shops change or a new price arrives.
  const shops = item.shops.join(',');
  useEffect(() => {
    const params = new URLSearchParams({ days: '90', shops });
    api<PricePoint[]>(`/games/${item.gameId}/prices?${params}`).then(setPoints).catch(() => setPoints([]));
  }, [item.gameId, item.priceCents, shops]);

  const data = points.map((p) => ({ time: new Date(p.fetchedAt).getTime(), euro: p.priceCents / 100 }));
  const lowest = points.length ? Math.min(...points.map((p) => p.priceCents)) : null;

  return (
    <div className="flex flex-col gap-4 rounded-[32px] bg-panel p-7">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Storico prezzo</h2>
        <span className="text-xs text-muted">ultimi 90 giorni</span>
      </div>

      {data.length < 2 ? (
        <p className="py-10 text-center text-sm text-muted">Servono almeno due controlli per disegnare il grafico.</p>
      ) : (
        <div className="h-44">
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#2a2e55" vertical={false} />
              <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => dayFormat.format(t)} stroke="#9aa0c8" fontSize={11} />
              <YAxis stroke="#9aa0c8" fontSize={11} tickFormatter={(v) => `${v}€`} />
              <Tooltip
                contentStyle={{ background: '#1e2142', border: 'none', borderRadius: 12 }}
                labelFormatter={(t) => dayFormat.format(Number(t))}
                formatter={(v) => [formatEuro(Number(v) * 100), 'Prezzo']}
              />
              <ReferenceLine y={item.targetPriceCents / 100} stroke="#9db0ff" strokeDasharray="5 5" label={{ value: 'soglia', fill: '#9db0ff', fontSize: 11, position: 'insideTopLeft' }} />
              <Line type="stepAfter" dataKey="euro" stroke="#ff5a3c" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {lowest !== null && (
        <div className="flex justify-between text-[13px] text-muted">
          <span>Minimo nel periodo {formatEuro(lowest)}</span>
          {item.shop && <span>{item.shop}</span>}
        </div>
      )}
    </div>
  );
}
