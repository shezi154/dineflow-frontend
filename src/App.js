import React, { useState, useEffect } from 'react';
import Login from './Login';
import AdminDashboard from './AdminDashboard';
import WaiterDashboard from './WaiterDashboard';
import ChefDashboard from './ChefDashboard';
import CashierDashboard from './CashierDashboard';
import { setToken } from './api';

export default function App() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        const savedToken = sessionStorage.getItem('token');
        const savedUser = sessionStorage.getItem('user');
        if (savedToken && savedUser) {
            setToken(savedToken);
            setUser(JSON.parse(savedUser));
        }
    }, []);

    const handleLogin = (user) => {
        sessionStorage.setItem('user', JSON.stringify(user));
        setUser(user);
    };

    const handleLogout = () => {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        setUser(null);
    };

    if (!user) return <Login onLogin={handleLogin} />;

    switch (user.role) {
        case 'admin':   return <AdminDashboard user={user} onLogout={handleLogout} />;
        case 'waiter':  return <WaiterDashboard user={user} onLogout={handleLogout} />;
        case 'chef':    return <ChefDashboard user={user} onLogout={handleLogout} />;
        case 'cashier': return <CashierDashboard user={user} onLogout={handleLogout} />;
        default:        return <Login onLogin={handleLogin} />;
    }
}