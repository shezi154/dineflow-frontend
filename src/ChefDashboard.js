import React, { useEffect, useState } from 'react';
import API, { setToken } from './api';

export default function ChefDashboard({ user, onLogout }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (token) setToken(token);
    loadOrders();

    const eventSource = new EventSource('https://dineflow-backend-production.up.railway.app/api/events');
    eventSource.onmessage = (e) => {
        const { type, order } = JSON.parse(e.data);
        if (type === 'NEW_ORDER') loadOrders();
        if (type === 'ORDER_UPDATED') setOrders(prev =>
            prev.map(o => o.id === order.id ? { ...o, ...order } : o)
                .filter(o => ['confirmed', 'preparing'].includes(o.status))
        );
    };
    return () => eventSource.close();
}, []);

  const loadOrders = () => {
    API.get('/orders')
        .then(res => {
            setOrders(res.data.orders.filter(o => ['confirmed','preparing'].includes(o.status)));
            setLoading(false);
        })
        .catch(() => setLoading(false));
};

    const updateStatus = async (id, status) => {
        try {
            await API.patch(`/orders/${id}/status`, { status });
            loadOrders();
        } catch (err) {
            alert('Error updating status');
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.headerTitle}>👨‍🍳 Kitchen Display — {user.name}</h2>
                <div style={styles.headerRight}>
                    <span style={styles.liveTag}>🔴 LIVE</span>
                    <button style={styles.logoutBtn} onClick={onLogout}>Logout</button>
                </div>
            </div>

            <div style={styles.content}>
                {loading ? <p style={{color:'#fff'}}>Loading...</p> : orders.length === 0 ? (
                    <div style={styles.noOrders}>
                        <p style={{fontSize:'48px'}}>✅</p>
                        <p style={{color:'#fff', fontSize:'20px'}}>All orders are ready!</p>
                    </div>
                ) : (
                    <div style={styles.ordersGrid}>
                        {orders.map(o => (
                            <OrderCard key={o.id} order={o} onUpdate={updateStatus} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function OrderCard({ order, onUpdate }) {
    const [items, setItems] = useState([]);

    useEffect(() => {
        API.get(`/orders/${order.id}`).then(res => setItems(res.data.items));
    }, [order.id]);

    const isNew = order.status === 'confirmed';

    return (
        <div style={{...styles.orderCard, ...(isNew ? styles.orderCardNew : {})}}>
            <div style={styles.orderHeader}>
                <strong style={{fontSize:'18px'}}>{order.order_no}</strong>
                <span style={{fontSize:'13px', color:'#999'}}>Table {order.table_no || 'Takeaway'}</span>
            </div>
            <div style={{marginBottom:'12px'}}>
                {items.map(item => (
                    <div key={item.id} style={styles.itemRow}>
                        <span style={styles.itemQty}>×{item.quantity}</span>
                        <span style={styles.itemName}>{item.item_name}</span>
                        <span style={styles.prepTime}>{item.prep_time}m</span>
                    </div>
                ))}
            </div>
            <div style={styles.orderTime}>
                🕐 {new Date(order.created_at).toLocaleTimeString()}
            </div>
            {isNew ? (
                <button style={{...styles.actionBtn, background:'#e67e22'}} onClick={() => onUpdate(order.id, 'preparing')}>
                    🔥 Start Preparing
                </button>
            ) : (
                <button style={{...styles.actionBtn, background:'#27ae60'}} onClick={() => onUpdate(order.id, 'ready')}>
                    ✅ Mark Ready
                </button>
            )}
        </div>
    );
}

const styles = {
    container: { minHeight: '100vh', background: '#1a1a2e' },
    header: { background: '#144ff0', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333' },
    headerTitle: { color: '#fff', margin: 0, fontSize: '20px' },
    headerRight: { display: 'flex', alignItems: 'center', gap: '16px' },
    liveTag: { background: '#e74c3c', color: '#fff', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' },
    logoutBtn: { background: 'rgba(211, 25, 25, 0.1)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' },
    content: { padding: '24px' },
    noOrders: { textAlign: 'center', marginTop: '100px' },
    ordersGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' },
    orderCard: { background: '#16213e', borderRadius: '12px', padding: '16px', border: '2px solid #333' },
    orderCardNew: { border: '2px solid #e74c3c', boxShadow: '0 0 20px rgba(231,76,60,0.3)' },
    orderHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid #333' },
    itemRow: { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', borderBottom: '1px solid #222' },
    itemQty: { background: '#e74c3c', color: '#fff', borderRadius: '4px', padding: '2px 6px', fontSize: '13px', fontWeight: 'bold' },
    itemName: { color: '#fff', flex: 1, fontSize: '14px' },
    prepTime: { color: '#f39c12', fontSize: '12px' },
    orderTime: { color: '#666', fontSize: '12px', marginBottom: '12px' },
    actionBtn: { width: '100%', padding: '12px', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' },
};