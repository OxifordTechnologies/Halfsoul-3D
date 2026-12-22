'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AdminDashboardPage() {
  const [token, setToken] = useState<string>('');
  const [email, setEmail] = useState('admin@halfsoul.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'enquiries' | 'projects' | 'services' | 'reviews' | 'about' | 'settings'>('overview');
  const [stats, setStats] = useState<any>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('hs_admin_token');
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/admin/dashboard`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setStats)
      .catch(() => {
        localStorage.removeItem('hs_admin_token');
        setToken('');
      });
    fetch(`${API}/admin/enquiries`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => setEnquiries(d.data || []))
      .catch(() => {});
  }, [token]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('hs_admin_token', data.token);
      setToken(data.token);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    }
  }

  if (!token) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#1E1A18', color: '#F5E9DC', padding: 24 }}>
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 400, background: '#302018', padding: 32, borderRadius: 20, border: '1px solid rgba(217,192,169,.3)' }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>HALF SOUL Admin</h1>
          <p style={{ fontSize: 13, color: '#D9C0A9', marginBottom: 20 }}>Sign in to manage projects, services, reviews, and enquiries.</p>
          {error && <p style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Admin Email" required style={{ width: '100%', padding: 12, borderRadius: 10, marginBottom: 12, background: '#1E1A18', color: '#F5E9DC', border: '1px solid rgba(217,192,169,.3)' }} />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" required style={{ width: '100%', padding: 12, borderRadius: 10, marginBottom: 16, background: '#1E1A18', color: '#F5E9DC', border: '1px solid rgba(217,192,169,.3)' }} />
          <button type="submit" style={{ width: '100%', padding: 12, borderRadius: 999, background: '#D9C0A9', color: '#1E1A18', fontWeight: 600, border: 0, cursor: 'pointer' }}>Sign In</button>
        </form>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', background: '#1E1A18', color: '#F5E9DC', padding: '28px 32px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, borderBottom: '1px solid rgba(217,192,169,.2)', paddingBottom: 16 }}>
        <h1 style={{ fontSize: 22, letterSpacing: '0.12em' }}>HALF SOUL — ADMIN</h1>
        <button onClick={() => { localStorage.removeItem('hs_admin_token'); setToken(''); }} style={{ padding: '8px 18px', borderRadius: 999, background: 'rgba(217,192,169,.16)', color: '#F5E9DC', border: '1px solid rgba(217,192,169,.4)', cursor: 'pointer' }}>Logout</button>
      </header>
      <nav style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {(['overview', 'enquiries', 'projects', 'services', 'reviews', 'about', 'settings'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 16px', borderRadius: 999, background: tab === t ? '#D9C0A9' : '#302018', color: tab === t ? '#1E1A18' : '#F5E9DC', border: '1px solid rgba(217,192,169,.25)', textTransform: 'capitalize', cursor: 'pointer' }}>{t}</button>
        ))}
      </nav>
      {tab === 'overview' && (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Total Projects</div><strong style={{ fontSize: 28 }}>{stats?.projects?.total ?? 0}</strong></div>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Published Projects</div><strong style={{ fontSize: 28 }}>{stats?.projects?.published ?? 0}</strong></div>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Total Enquiries</div><strong style={{ fontSize: 28 }}>{stats?.enquiries?.total ?? 0}</strong></div>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Pending Enquiries</div><strong style={{ fontSize: 28 }}>{stats?.enquiries?.pending ?? 0}</strong></div>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Services</div><strong style={{ fontSize: 28 }}>{stats?.services ?? 0}</strong></div>
          <div style={{ background: '#302018', padding: 20, borderRadius: 16 }}><div>Testimonials</div><strong style={{ fontSize: 28 }}>{stats?.testimonials ?? 0}</strong></div>
        </section>
      )}
      {tab === 'enquiries' && (
        <section style={{ display: 'grid', gap: 12 }}>
          {enquiries.length === 0 ? <p style={{ color: '#D9C0A9' }}>No enquiries yet.</p> : enquiries.map((enq) => (
            <div key={enq.id} style={{ background: '#302018', padding: 18, borderRadius: 14, border: '1px solid rgba(217,192,169,.2)' }}>
              <strong>{enq.name}</strong> ({enq.email}) — <em>{enq.project_type}</em> [{enq.status}]
              <p style={{ marginTop: 6, fontSize: 14, color: '#D9C0A9' }}>{enq.message}</p>
            </div>
          ))}
        </section>
      )}
      {tab !== 'overview' && tab !== 'enquiries' && (
        <section style={{ background: '#302018', padding: 24, borderRadius: 16 }}>
          <p style={{ color: '#D9C0A9' }}>Manage <strong>{tab}</strong> via the connected REST API at <code>{API}/admin/{tab}</code>.</p>
        </section>
      )}
    </main>
  );
}
