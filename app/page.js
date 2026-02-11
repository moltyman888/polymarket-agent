import { useState, useEffect } from 'react';

export default function Dashboard() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then(data => {
        setStatus(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        background: '#0a0a0a', 
        color: '#00ff00', 
        fontFamily: 'monospace',
        padding: '40px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        Loading agent status...
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#0a0a0a', 
      color: '#00ff00', 
      fontFamily: 'monospace',
      padding: '40px'
    }}>
      <header style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '40px',
        borderBottom: '1px solid #333',
        paddingBottom: '20px'
      }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold' }}>
            🤖 Polymarket Agent
          </h1>
          <p style={{ color: '#666' }}>Autonomous Trading Dashboard</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ 
            padding: '8px 16px', 
            background: status?.alive ? '#004400' : '#440000',
            borderRadius: '4px',
            display: 'inline-block'
          }}>
            {status?.alive ? '🟢 ALIVE' : '🔴 DEAD'}
          </div>
        </div>
      </header>

      {status && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          marginBottom: '40px'
        }}>
          <StatCard label="Balance" value={`$${status.balance?.toFixed(2)}`} />
          <StatCard label="P&L" value={`$${status.totalProfitLoss?.toFixed(2)}`} />
          <StatCard label="Trades" value={status.tradesCount || 0} />
          <StatCard label="API Costs" value={`$${status.apiCosts?.toFixed(2)}`} />
        </div>
      )}

      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Recent Trades</h2>
        {status?.recentTrades?.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333', textAlign: 'left' }}>
                <th style={{ padding: '12px', color: '#666' }}>Market</th>
                <th style={{ padding: '12px', color: '#666' }}>Direction</th>
                <th style={{ padding: '12px', color: '#666' }}>Amount</th>
                <th style={{ padding: '12px', color: '#666' }}>Fair Value</th>
                <th style={{ padding: '12px', color: '#666' }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {status.recentTrades.map((trade, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '12px' }}>{trade.market?.substring(0, 40)}...</td>
                  <td style={{ padding: '12px', color: trade.direction === 'YES' ? '#00ff00' : '#ff0000' }}>
                    {trade.direction}
                  </td>
                  <td style={{ padding: '12px' }}>${trade.amount?.toFixed(2)}</td>
                  <td style={{ padding: '12px' }}>{(trade.fairValue * 100)?.toFixed(1)}%</td>
                  <td style={{ padding: '12px', color: '#666' }}>
                    {new Date(trade.timestamp).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ color: '#666' }}>No trades yet. Agent scanning markets...</p>
        )}
      </section>

      <footer style={{ 
        borderTop: '1px solid #333', 
        paddingTop: '20px',
        color: '#666',
        fontSize: '12px'
      }}>
        <p>Agent Status: {status?.lastRun ? `Last run: ${new Date(status.lastRun).toLocaleString()}` : 'Never run'}</p>
        <p>Deploy: Vercel | Scanner: Polymarket API | Analyzer: Minimax</p>
      </footer>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div style={{ 
      background: '#111', 
      padding: '24px', 
      borderRadius: '12px',
      border: '1px solid #333'
    }}>
      <div style={{ color: '#666', fontSize: '12px', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{value}</div>
    </div>
  );
}
