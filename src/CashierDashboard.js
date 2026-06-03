import React, { useEffect, useState } from 'react';
import API, { setToken } from './api';

export default function CashierDashboard({ user, onLogout }) {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderDetail, setOrderDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [payMethod, setPayMethod] = useState('cash');
    const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvv: '' });
    const [jazzNum, setJazzNum] = useState('');
    const [easyNum, setEasyNum] = useState('');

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
                .filter(o => ['ready', 'served', 'confirmed', 'preparing'].includes(o.status))
        );
    };
    return () => eventSource.close();
}, []);
const loadOrders = () => {
    API.get('/orders')
        .then(res => {
            setOrders(res.data.orders.filter(o => ['ready','served','confirmed','preparing'].includes(o.status)));
            setLoading(false);
        })
        .catch(() => setLoading(false));
};

    const selectOrder = async (order) => {
        setSelectedOrder(order);
        const res = await API.get(`/orders/${order.id}`);
        setOrderDetail(res.data);
    };

    const processPayment = async () => {
        if (payMethod === 'card') {
            if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv) {
                alert('Please fill card details!'); return;
            }
        }
        if (payMethod === 'jazzcash' && !jazzNum) {
            alert('Please enter JazzCash number!'); return;
        }
        if (payMethod === 'easypaisa' && !easyNum) {
            alert('Please enter EasyPaisa number!'); return;
        }
        try {
            await API.post(`/orders/${selectedOrder.id}/payment`, { payment_method: payMethod });
            alert('Payment successful! 🎉');
            setSelectedOrder(null);
            setOrderDetail(null);
            setCardDetails({ number: '', expiry: '', cvv: '' });
            setJazzNum('');
            setEasyNum('');
            loadOrders();
        } catch (err) {
            alert(err.response?.data?.message || 'Error');
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.headerTitle}>💰 Cashier — {user.name}</h2>
                <button style={styles.logoutBtn} onClick={onLogout}>Logout</button>
            </div>

            <div style={styles.layout}>
                <div style={styles.leftPanel}>
                    <h3 style={styles.panelTitle}>Active Orders</h3>
                    {loading ? <p>Loading...</p> : orders.length === 0 ? (
                        <p style={{color:'#999', textAlign:'center', marginTop:'40px'}}>No active orders</p>
                    ) : (
                        orders.map(o => (
                            <div key={o.id}
                                style={{...styles.orderRow, ...(selectedOrder?.id===o.id?styles.orderRowSelected:{})}}
                                onClick={() => selectOrder(o)}>
                                <div>
                                    <strong>{o.order_no}</strong>
                                    <p style={{color:'#999', fontSize:'12px', margin:'2px 0'}}>Table {o.table_no || 'Takeaway'}</p>
                                </div>
                                <div style={{textAlign:'right'}}>
                                    <strong style={{color:'#e74c3c'}}>Rs {o.total_amount}</strong>
                                    <p style={{color:'#f39c12', fontSize:'12px', margin:'2px 0'}}>{o.status}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div style={styles.rightPanel}>
                    {!selectedOrder ? (
                        <div style={styles.noSelection}>
                            <p style={{fontSize:'48px'}}>👈</p>
                            <p style={{color:'#999', fontSize:'16px'}}>Select an Order</p>
                        </div>
                    ) : (
                        <div>
                            <h3 style={styles.panelTitle}>{selectedOrder.order_no} — Bill</h3>
                            <div style={styles.billCard}>
                                {orderDetail?.items.map(item => (
                                    <div key={item.id} style={styles.billItem}>
                                        <span>{item.item_name} ×{item.quantity}</span>
                                        <span>Rs {item.subtotal}</span>
                                    </div>
                                ))}
                                <div style={styles.billDivider} />
                                <div style={styles.billItem}>
                                    <span>Subtotal</span>
                                    <span>Rs {selectedOrder.subtotal}</span>
                                </div>
                                <div style={styles.billItem}>
                                    <span>Tax (16%)</span>
                                    <span>Rs {selectedOrder.tax_amount}</span>
                                </div>
                                <div style={{...styles.billItem, fontWeight:'bold', fontSize:'18px', color:'#e74c3c'}}>
                                    <span>Total</span>
                                    <span>Rs {selectedOrder.total_amount}</span>
                                </div>
                            </div>

                            <h4 style={{margin:'16px 0 8px', color:'#333'}}>Payment Method:</h4>
                            <div style={styles.payMethods}>
                                {['cash','card','jazzcash','easypaisa'].map(m => (
                                    <button key={m} style={{...styles.payBtn, ...(payMethod===m?styles.payBtnActive:{})}} onClick={() => setPayMethod(m)}>
                                        {m==='cash'?'💵':m==='card'?'💳':m==='jazzcash'?'📱':'📲'} {m.toUpperCase()}
                                    </button>
                                ))}
                            </div>

                            {payMethod === 'card' && (
                                <div style={styles.detailForm}>
                                    <p style={styles.detailTitle}>💳 Card Details</p>
                                    <input style={styles.detailInput} placeholder="Card Number (1234 5678 9012 3456)" maxLength="19"
                                        value={cardDetails.number} onChange={e => setCardDetails({...cardDetails, number: e.target.value})} />
                                    <div style={{display:'flex', gap:'10px'}}>
                                        <input style={{...styles.detailInput, flex:1}} placeholder="Expiry (MM/YY)"
                                            value={cardDetails.expiry} onChange={e => setCardDetails({...cardDetails, expiry: e.target.value})} />
                                        <input style={{...styles.detailInput, flex:1}} placeholder="CVV"
                                            value={cardDetails.cvv} onChange={e => setCardDetails({...cardDetails, cvv: e.target.value})} />
                                    </div>
                                </div>
                            )}

                            {payMethod === 'jazzcash' && (
                                <div style={styles.detailForm}>
                                    <p style={styles.detailTitle}>📱 JazzCash Number</p>
                                    <input style={styles.detailInput} placeholder="03XX XXXXXXX" maxLength="11"
                                        value={jazzNum} onChange={e => setJazzNum(e.target.value)} />
                                </div>
                            )}

                            {payMethod === 'easypaisa' && (
                                <div style={styles.detailForm}>
                                    <p style={styles.detailTitle}>📲 EasyPaisa Number</p>
                                    <input style={styles.detailInput} placeholder="03XX XXXXXXX" maxLength="11"
                                        value={easyNum} onChange={e => setEasyNum(e.target.value)} />
                                </div>
                            )}

                            <button style={styles.payNowBtn} onClick={processPayment}>
                                ✅ Receive Payment — Rs {selectedOrder.total_amount}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: { minHeight: '100vh', background: '#f5f5f5' },
    header: { background: '#3f12f3', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { color: '#fff', margin: 0, fontSize: '20px' },
    logoutBtn: { background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' },
    layout: { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0', height: 'calc(100vh - 60px)' },
    leftPanel: { background: '#fff', borderRight: '1px solid #eee', padding: '16px', overflowY: 'auto' },
    rightPanel: { padding: '24px', overflowY: 'auto' },
    panelTitle: { color: '#333', marginBottom: '16px', fontSize: '16px', fontWeight: 'bold' },
    orderRow: { padding: '14px', borderRadius: '10px', marginBottom: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', border: '1px solid #eee', background: '#fafafa' },
    orderRowSelected: { background: '#fff9f0', border: '1px solid #f39c12' },
    noSelection: { textAlign: 'center', marginTop: '100px' },
    billCard: { background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: '16px' },
    billItem: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: '14px' },
    billDivider: { height: '1px', background: '#333', margin: '8px 0' },
    payMethods: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' },
    payBtn: { padding: '12px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '500' },
    payBtnActive: { background: '#f39c12', color: '#fff', border: '1px solid #f39c12' },
    payNowBtn: { width: '100%', padding: '16px', background: '#27ae60', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' },
    detailForm: { background: '#fff9f0', padding: '16px', borderRadius: '10px', marginBottom: '12px', border: '1px solid #f39c12' },
    detailTitle: { fontWeight: 'bold', color: '#f39c12', marginBottom: '10px', fontSize: '14px' },
    detailInput: { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', marginBottom: '8px', boxSizing: 'border-box' },
};