import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, CheckCircle, ShoppingCart } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import api from '../utils/api';

const ProductivityIndicator = ({ user }) => {
    const { t } = useLanguage();
    const [stats, setStats] = useState({
        todayVisits: 0,
        dailyTarget: 5,
        todayOrders: 0,
        todaySales: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTodayStats = async () => {
            try {
                // Fetch today's visits
                const today = new Date().toISOString().split('T')[0];
                const visitsRes = await api.get(`/visits?date_from=${today}&date_to=${today}`);
                const todayVisits = Array.isArray(visitsRes.data) ? visitsRes.data.length : 0;

                // Fetch today's orders
                const ordersRes = await api.get(`/orders?date_from=${today}&date_to=${today}`);
                const orders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
                const todayOrders = orders.length;
                const todaySales = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);

                setStats({
                    todayVisits,
                    dailyTarget: 5,
                    todayOrders,
                    todaySales
                });
            } catch (error) {
                console.error('Failed to fetch productivity stats:', error);
            } finally {
                setLoading(false);
            }
        };

        if (user?.role === 'medical_rep') {
            fetchTodayStats();
            // Refresh every 5 minutes
            const interval = setInterval(fetchTodayStats, 5 * 60 * 1000);
            return () => clearInterval(interval);
        } else {
            setLoading(false);
        }
    }, [user]);

    // Only show for medical reps
    if (user?.role !== 'medical_rep' || loading) {
        return null;
    }

    const progressPercent = Math.min((stats.todayVisits / stats.dailyTarget) * 100, 100);
    const progressColor = progressPercent >= 80 ? 'bg-green-500' : progressPercent >= 50 ? 'bg-yellow-500' : 'bg-red-500';

    return (
        <div className="hidden md:flex items-center gap-4 px-3 py-1.5 bg-gradient-to-r from-primary/5 to-transparent rounded-lg border border-primary/10">
            {/* Visits Progress */}
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium text-slate-700">
                        {stats.todayVisits}/{stats.dailyTarget}
                    </span>
                </div>
                <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                        className={`h-full ${progressColor} transition-all duration-300`}
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
            </div>

            {/* Orders Today */}
            <div className="flex items-center gap-1 text-sm text-slate-600">
                <ShoppingCart className="h-4 w-4 text-orange-500" />
                <span>{stats.todayOrders}</span>
            </div>

            {/* Sales Today */}
            {stats.todaySales > 0 && (
                <div className="flex items-center gap-1 text-sm text-slate-600">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <span>{stats.todaySales.toLocaleString()}</span>
                </div>
            )}
        </div>
    );
};

export default ProductivityIndicator;
