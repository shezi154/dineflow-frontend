import React, { useEffect, useState } from 'react';
import API, { setToken } from './api';

export default function WaiterDashboard({ user, onLogout }) {
    const [tables, setTables] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [cart, setCart] = useState([]);
    const [tab, setTab] = useState('tables');
    const [loading, setLoading] = useState(true);
    const [selCat, setSelCat] = useState('all');

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (token) setToken(token);
    loadData();

    const eventSource = new EventSource('https://dineflow-backend-production.up.railway.app/api/events');
    eventSource.onmessage = (e) => {
        const { type } = JSON.parse(e.data);
        if (type === 'NEW_ORDER' || type === 'ORDER_UPDATED') loadData();
    };
    return () => eventSource.close();
}, []);

  const loadData = () => {
    Promise.all([
        API.get('/orders/tables'),
        API.get('/menu/items'),
        API.get('/menu/categories'),
    ]).then(([t, m, c]) => {
        setTables(t.data.tables);
        setMenuItems(m.data.items);
        setCategories(c.data.categories);
        setLoading(false);
    }).catch(() => setLoading(false));
};
    const addToCart = (item) => {
        const existing = cart.find(c => c.item_id === item.id);
        if (existing) {
            setCart(cart.map(c => c.item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart([...cart, { item_id: item.id, name: item.name, price: item.price, quantity: 1 }]);
        }
    };

    const removeFromCart = (item_id) => setCart(cart.filter(c => c.item_id !== item_id));

    const cartTotal = cart.reduce((sum, c) => sum + (c.price * c.quantity), 0);

    const placeOrder = async () => {
        if (!selectedTable) { alert('Select a Table!'); return; }
        if (cart.length === 0) { alert('Cart is empty!'); return; }
        try {
            await API.post('/orders', {
                table_id: selectedTable.id,
                order_type: 'dine_in',
                items: cart.map(c => ({ item_id: c.item_id, quantity: c.quantity }))
            });
            alert('Order placed successfully!');
            setCart([]);
            setSelectedTable(null);
            setTab('tables');
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || 'Error');
        }
    };

    const filteredItems = selCat === 'all' ? menuItems : menuItems.filter(i => i.category_id === selCat);

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.headerTitle}>🧑‍💼 Waiter — {user.name}</h2>
                <div style={styles.headerRight}>
                    <span style={styles.cartCount}>🛒 {cart.length} items</span>
                    <button style={styles.logoutBtn} onClick={onLogout}>Logout</button>
                </div>
            </div>

            <div style={styles.tabs}>
                {['tables', 'menu', 'cart'].map(t => (
                    <button key={t} style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }} onClick={() => setTab(t)}>
                        {t === 'tables' ? '🪑 Tables' : t === 'menu' ? '🍔 Menu' : '🛒 Cart' + (cart.length > 0 ? ` (${cart.length})` : '')}
                    </button>
                ))}
            </div>

            <div style={styles.content}>
                {loading ? <p>Loading...</p> : tab === 'tables' ? (
                    <div>
                        <p style={styles.sectionTitle}>Select a Table</p>
                        <div style={styles.tablesGrid}>
                            {tables.map(t => (
                                <div key={t.id}
                                    style={{ ...styles.tableCard, ...(selectedTable?.id === t.id ? styles.tableSelected : {}), ...(t.status === 'occupied' ? styles.tableOccupied : {}) }}
                                    onClick={() => { setSelectedTable(t); setTab('menu'); }}>
                                    <p style={styles.tableNo}>Table {t.table_no}</p>
                                    <p style={styles.tableCap}>👥 {t.capacity} seats</p>
                                    <span style={{ ...styles.badge, background: t.status === 'available' ? '#eaf3de' : '#faeeda', color: t.status === 'available' ? '#27ae60' : '#e67e22' }}>
                                        {t.status}
                                    </span>
                                    {t.active_order_no && <p style={styles.orderNo}>{t.active_order_no}</p>}
                                </div>
                            ))}
                        </div>
                    </div>
                ) : tab === 'menu' ? (
                    <div>
                        {selectedTable && <p style={styles.sectionTitle}>Table {selectedTable.table_no} Order</p>}
                        <div style={styles.catScroll}>
                            <button style={{ ...styles.catBtn, ...(selCat === 'all' ? styles.catActive : {}) }} onClick={() => setSelCat('all')}>All</button>
                            {categories.map(c => (
                                <button key={c.id} style={{ ...styles.catBtn, ...(selCat === c.id ? styles.catActive : {}) }} onClick={() => setSelCat(c.id)}>
                                    {c.icon} {c.name}
                                </button>
                            ))}
                        </div>
                        <div style={styles.menuGrid}>
                            {filteredItems.map(item => (
                                <div key={item.id} style={styles.menuCard}>
                                    {item.image_url
                                        ? <img src={item.image_url} alt={item.name} style={styles.menuImg} />
                                        : <div style={styles.menuImgPlaceholder}>🍽️</div>
                                    }
                                    <div style={{ padding: '12px' }}>
                                        <p style={styles.itemName}>{item.name}</p>
                                        <p style={styles.itemDesc}>{item.description}</p>
                                        <div style={styles.itemBottom}>
                                            <span style={styles.itemPrice}>Rs {item.price}</span>
                                            <button style={styles.addBtn} onClick={() => addToCart(item)}>+ Add</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div>
                        <p style={styles.sectionTitle}>🛒 Cart — {selectedTable ? `Table ${selectedTable.table_no}` : 'No table'}</p>
                        {cart.length === 0 ? <p style={{ color: '#999', textAlign: 'center', marginTop: '40px' }}>Cart is empty</p> : (
                            <div>
                                {cart.map(c => (
                                    <div key={c.item_id} style={styles.cartItem}>
                                        <div>
                                            <p style={{ fontWeight: 'bold', margin: 0 }}>{c.name}</p>
                                            <p style={{ color: '#999', margin: 0, fontSize: '13px' }}>Rs {c.price} × {c.quantity}</p>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <strong style={{ color: '#e74c3c' }}>Rs {c.price * c.quantity}</strong>
                                            <button onClick={() => removeFromCart(c.item_id)} style={styles.removeBtn}>✕</button>
                                        </div>
                                    </div>
                                ))}
                                <div style={styles.cartTotal}>
                                    <span>Subtotal</span><span>Rs {cartTotal}</span>
                                </div>
                                <div style={styles.cartTotal}>
                                    <span>Tax (16%)</span><span>Rs {Math.round(cartTotal * 0.16)}</span>
                                </div>
                                <div style={{ ...styles.cartTotal, fontWeight: 'bold', fontSize: '18px', color: '#e74c3c' }}>
                                    <span>Total</span><span>Rs {Math.round(cartTotal * 1.16)}</span>
                                </div>
                                <button style={styles.orderBtn} onClick={placeOrder}>✅ Place Order</button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

const styles = {
    container: { minHeight: '100vh', background: '#f5f5f5' },
    header: { background: '#2ecc71', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { color: '#fff', margin: 0, fontSize: '20px' },
    headerRight: { display: 'flex', alignItems: 'center', gap: '16px' },
    cartCount: { color: '#fff', fontSize: '14px', background: 'rgba(0,0,0,0.2)', padding: '4px 12px', borderRadius: '20px' },
    logoutBtn: { background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' },
    tabs: { display: 'flex', gap: '8px', padding: '16px 24px 0' },
    tab: { padding: '10px 20px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: '14px' },
    tabActive: { background: '#2ecc71', color: '#fff', border: '1px solid #2ecc71' },
    content: { padding: '16px 24px' },
    sectionTitle: { fontSize: '16px', fontWeight: 'bold', color: '#333', marginBottom: '12px' },
    tablesGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px' },
    tableCard: { background: '#fff', padding: '16px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', border: '2px solid transparent' },
    tableSelected: { border: '2px solid #2ecc71' },
    tableOccupied: { background: '#fff9f0' },
    tableNo: { fontSize: '18px', fontWeight: 'bold', color: '#333', margin: '0 0 4px' },
    tableCap: { fontSize: '12px', color: '#999', margin: '0 0 8px' },
    orderNo: { fontSize: '11px', color: '#e67e22', marginTop: '4px' },
    badge: { padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '500' },
    catScroll: { display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '16px', paddingBottom: '4px' },
    catBtn: { padding: '8px 16px', borderRadius: '20px', border: '1px solid #ddd', background: '#fff', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '13px' },
    catActive: { background: '#2ecc71', color: '#fff', border: '1px solid #2ecc71' },
    menuGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' },
    menuCard: { background: '#fff', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', overflow: 'hidden' },
    menuImg: { width: '100%', height: '140px', objectFit: 'cover' },
    menuImgPlaceholder: { width: '100%', height: '140px', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px' },
    itemName: { fontWeight: 'bold', color: '#333', margin: '0 0 4px', fontSize: '14px' },
    itemDesc: { fontSize: '12px', color: '#999', margin: '0 0 10px' },
    itemBottom: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    itemPrice: { fontWeight: 'bold', color: '#e74c3c', fontSize: '15px' },
    addBtn: { background: '#2ecc71', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
    cartItem: { background: '#fff', padding: '14px 16px', borderRadius: '10px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
    removeBtn: { background: '#ffebeb', color: '#e74c3c', border: 'none', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer' },
    cartTotal: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #eee', fontSize: '15px' },
    orderBtn: { width: '100%', padding: '16px', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', marginTop: '12px' },
};