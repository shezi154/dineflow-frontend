import React, { useState } from 'react';
import API, { setToken } from './api';

export default function Login({ onLogin }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await API.post('/auth/login', { email, password });
            const { token, user } = res.data;
            setToken(token);
            sessionStorage.setItem('user', JSON.stringify(user));
            onLogin(user);
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.logo}>🍕 DineFlow POS</h1>
                <h2 style={styles.title}>Login</h2>
                {error && <div style={styles.error}>{error}</div>}
                <form onSubmit={handleLogin}>
                    <input style={styles.input} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
                    <input style={styles.input} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
                    <button style={styles.btn} type="submit" disabled={loading}>
                        {loading ? 'Loading...' : 'Login'}
                    </button>
                </form>
               
            </div>
        </div>
    );
}

const styles = {
    container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1a1a2e, #16213e)' },
    card: { background: '#fff', padding: '40px', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', width: '400px' },
    logo: { textAlign: 'center', fontSize: '36px', marginBottom: '4px' },
    title: { textAlign: 'center', color: '#e74c3c', marginBottom: '24px', fontSize: '22px' },
    error: { background: '#ffebeb', color: '#cc0000', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '14px', textAlign: 'center' },
    input: { width: '100%', padding: '12px', marginBottom: '12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '15px', boxSizing: 'border-box' },
    btn: { width: '100%', padding: '14px', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' },
    hints: { marginTop: '20px', background: '#f8f8f8', padding: '12px', borderRadius: '8px' },
    hint: { fontSize: '12px', color: '#666', margin: '3px 0' },
};