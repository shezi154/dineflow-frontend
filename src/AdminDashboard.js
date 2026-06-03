import React, { useEffect, useState } from 'react';
import API, { setToken } from './api';

export default function AdminDashboard({ user, onLogout }) {
    const [orders, setOrders] = useState([]);
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [tab, setTab] = useState('orders');
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ category_id: '', name: '', description: '', price: '', prep_time: '10' });

 useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (token) setToken(token);
    loadData();

    const eventSource = new EventSource('https://dineflow-backend-production.up.railway.app/api/events');
    eventSource.onmessage = (e) => {
        const { type, order } = JSON.parse(e.data);
        if (type === 'NEW_ORDER') {
            API.get('/orders').then(res => setOrders(res.data.orders));
        }
        if (type === 'ORDER_UPDATED') {
            API.get('/orders').then(res => setOrders(res.data.orders));
        }
    };
    eventSource.onerror = () => eventSource.close();
    return () => eventSource.close();
}, []);

  const loadData = () => {
    Promise.all([
        API.get('/orders'),
        API.get('/menu/items'),
        API.get('/menu/categories'),
    ]).then(([o, i, c]) => {
        setOrders(o.data.orders);
        setItems(i.data.items);
        setCategories(c.data.categories);
        setLoading(false);
    }).catch(() => setLoading(false));
};
    const totalRevenue = orders.filter(o => o.status === 'paid').reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);

    const addItem = async () => {
        try {
            await API.post('/menu/items', form);
            alert('Item added!');
            loadData();
            setForm({ category_id: '', name: '', description: '', price: '', prep_time: '10' });
        } catch (err) {
            alert(err.response?.data?.message || 'Error');
        }
    };

    const statusColor = (s) => ({ pending: '#f39c12', confirmed: '#3498db', preparing: '#e67e22', ready: '#27ae60', served: '#8e44ad', paid: '#27ae60', cancelled: '#e74c3c' }[s] || '#999');

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.headerTitle}>🍕 DineFlow POS — Admin</h2>
                <div style={styles.headerRight}>
                    <span style={styles.userName}>👤 {user.name}</span>
                    <button style={styles.logoutBtn} onClick={onLogout}>Logout</button>
                </div>
            </div>

            <div style={styles.metrics}>
                <div style={styles.metric}><p style={styles.mLabel}>Total Orders</p><p style={styles.mVal}>{orders.length}</p></div>
                <div style={styles.metric}><p style={styles.mLabel}>Revenue</p><p style={styles.mVal}>Rs {totalRevenue.toLocaleString()}</p></div>
                <div style={styles.metric}><p style={styles.mLabel}>Active</p><p style={styles.mVal}>{orders.filter(o => !['paid','cancelled'].includes(o.status)).length}</p></div>
                <div style={styles.metric}><p style={styles.mLabel}>Menu Items</p><p style={styles.mVal}>{items.length}</p></div>
            </div>

            <div style={styles.tabs}>
                {['orders','menu'].map(t => (
                    <button key={t} style={{...styles.tab, ...(tab===t?styles.tabActive:{})}} onClick={() => setTab(t)}>
                        {t === 'orders' ? '📋 Orders' : '🍔 Menu'}
                    </button>
                ))}
            </div>

            <div style={styles.content}>
                {loading ? <p>Loading...</p> : tab === 'orders' ? (
                    <table style={styles.table}>
                        <thead><tr style={styles.thead}>
                            <th style={styles.th}>Order No</th>
                            <th style={styles.th}>Table</th>
                            <th style={styles.th}>Waiter</th>
                            <th style={styles.th}>Total</th>
                            <th style={styles.th}>Status</th>
                            <th style={styles.th}>Time</th>
                        </tr></thead>
                        <tbody>
                            {orders.map(o => (
                                <tr key={o.id} style={styles.tr}>
                                    <td style={styles.td}><strong>{o.order_no}</strong></td>
                                    <td style={styles.td}>Table {o.table_no || 'Takeaway'}</td>
                                    <td style={styles.td}>{o.waiter_name || '-'}</td>
                                    <td style={styles.td}><strong style={{color:'#e74c3c'}}>Rs {o.total_amount}</strong></td>
                                    <td style={styles.td}><span style={{...styles.badge, background: statusColor(o.status)+'22', color: statusColor(o.status)}}>{o.status}</span></td>
                                    <td style={styles.td}>{new Date(o.created_at).toLocaleTimeString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div>
                        <div style={styles.formCard}>
                            <h4 style={{color:'#e74c3c', marginBottom:'12px'}}>➕ Add New Item</h4>
                            <div style={styles.formGrid}>
                                <select style={styles.input} value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}>
                                    <option value="">Select Category</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                                </select>
                                <input style={styles.input} placeholder="Item name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                                <input style={styles.input} placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                                <input style={styles.input} placeholder="Price (Rs)" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
                                <input style={styles.input} placeholder="Prep time (mins)" type="number" value={form.prep_time} onChange={e => setForm({...form, prep_time: e.target.value})} />
                            </div>
                            <button style={styles.addBtn} onClick={addItem}>Add Item</button>
                        </div>
                        <table style={styles.table}>
                            <thead><tr style={styles.thead}>
                                <th style={styles.th}>Item</th>
                                <th style={styles.th}>Category</th>
                                <th style={styles.th}>Price</th>
                                <th style={styles.th}>Prep Time</th>
                                <th style={styles.th}>Status</th>
                            </tr></thead>
                            <tbody>
                                {items.map(i => (
                                    <tr key={i.id} style={styles.tr}>
                                        <td style={styles.td}><strong>{i.name}</strong><br/><small style={{color:'#999'}}>{i.description}</small></td>
                                        <td style={styles.td}>{i.category_name}</td>
                                        <td style={styles.td}><strong style={{color:'#e74c3c'}}>Rs {i.price}</strong></td>
                                        <td style={styles.td}>{i.prep_time} mins</td>
                                        <td style={styles.td}><span style={{...styles.badge, background: i.is_available?'#eaf3de':'#ffebeb', color: i.is_available?'#27ae60':'#e74c3c'}}>{i.is_available?'Available':'Unavailable'}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

const styles = {
    container: { minHeight: '100vh', background: '#f5f5f5' },
    header: { background: '#e74c3c', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { color: '#fff', margin: 0, fontSize: '20px' },
    headerRight: { display: 'flex', alignItems: 'center', gap: '16px' },
    userName: { color: '#ffd0d0', fontSize: '14px' },
    logoutBtn: { background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' },
    metrics: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', padding: '16px 24px' },
    metric: { background: '#fff', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' },
    mLabel: { fontSize: '12px', color: '#999', margin: '0 0 6px' },
    mVal: { fontSize: '22px', fontWeight: 'bold', color: '#e74c3c', margin: 0 },
    tabs: { display: 'flex', gap: '8px', padding: '0 24px', marginBottom: '16px' },
    tab: { padding: '10px 20px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: '14px' },
    tabActive: { background: '#e74c3c', color: '#fff', border: '1px solid #e74c3c' },
    content: { padding: '0 24px 24px' },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' },
    thead: { background: '#f8f8f8' },
    th: { padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#666', fontWeight: '600', borderBottom: '1px solid #eee' },
    tr: { borderBottom: '1px solid #f0f0f0' },
    td: { padding: '12px 16px', fontSize: '14px', color: '#333' },
    badge: { padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' },
    formCard: { background: '#fff', padding: '20px', borderRadius: '12px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' },
    formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' },
    input: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', width: '100%', boxSizing: 'border-box' },
    addBtn: { background: '#e74c3c', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
};