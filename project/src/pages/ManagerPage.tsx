import { useState, useEffect, useCallback } from 'react';
import { useApp } from '../contexts/AppContext';
import { OrderWithItems } from '../lib/supabase';
import { useRealtimeOrders, useFetchOrders } from '../hooks/useRealtimeOrders';
import {
  BarChart3, Sun, Moon, LogOut, Package, Truck,
  CheckCircle2, XCircle, DollarSign, TrendingUp,
  Clock, Hash, Coffee, ShoppingBag
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

export default function ManagerPage() {
  const { sessionId, sessionCode, darkMode, toggleDarkMode, setRole, setSessionId, setSessionCode } = useApp();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [activeView, setActiveView] = useState<'dashboard' | 'orders'>('dashboard');
  const fetchOrders = useFetchOrders(sessionId!);

  const onOrderChange = useCallback((order: OrderWithItems) => {
    setOrders((prev) => {
      const exists = prev.find((o) => o.id === order.id);
      if (exists) return prev.map((o) => (o.id === order.id ? order : o));
      return [order, ...prev];
    });
  }, []);

  useRealtimeOrders(sessionId!, onOrderChange);

  useEffect(() => {
    fetchOrders().then(setOrders);
  }, [fetchOrders]);

  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const deliveredOrders = orders.filter((o) => o.status === 'delivered');
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter((o) => new Date(o.created_at) >= today);

  const todaySales = todayOrders
    .filter((o) => o.status === 'delivered')
    .reduce((sum, o) => sum + o.total, 0);

  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekOrders = orders.filter((o) => new Date(o.created_at) >= weekStart && o.status === 'delivered');
  const weekSales = weekOrders.reduce((sum, o) => sum + o.total, 0);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthOrders = orders.filter((o) => new Date(o.created_at) >= monthStart && o.status === 'delivered');
  const monthSales = monthOrders.reduce((sum, o) => sum + o.total, 0);

  const avgOrderValue = deliveredOrders.length > 0
    ? deliveredOrders.reduce((sum, o) => sum + o.total, 0) / deliveredOrders.length
    : 0;

  // Orders by hour chart
  const hourlyData = Array.from({ length: 24 }, (_, i) => {
    const hourOrders = todayOrders.filter((o) => new Date(o.created_at).getHours() === i);
    return {
      hour: `${i}:00`,
      orders: hourOrders.length,
      sales: hourOrders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0),
    };
  });

  // Top products
  const productCounts: Record<string, { name: string; count: number; revenue: number }> = {};
  orders.forEach((order) => {
    order.order_items.forEach((item) => {
      if (!productCounts[item.product_name]) {
        productCounts[item.product_name] = { name: item.product_name, count: 0, revenue: 0 };
      }
      productCounts[item.product_name].count += item.quantity;
      productCounts[item.product_name].revenue += item.price * item.quantity;
    });
  });
  const topProducts = Object.values(productCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Top tables
  const tableCounts: Record<number, { table: number; count: number; revenue: number }> = {};
  orders.forEach((order) => {
    if (!tableCounts[order.table_number]) {
      tableCounts[order.table_number] = { table: order.table_number, count: 0, revenue: 0 };
    }
    tableCounts[order.table_number].count++;
    tableCounts[order.table_number].revenue += order.total;
  });
  const topTables = Object.values(tableCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Status distribution for pie chart
  const statusData = [
    { name: 'Preparing', value: preparingOrders.length, color: '#f59e0b' },
    { name: 'Ready', value: readyOrders.length, color: '#10b981' },
    { name: 'Delivered', value: deliveredOrders.length, color: '#3b82f6' },
    { name: 'Cancelled', value: cancelledOrders.length, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  const getTimeDiff = (start: string, end: string | null) => {
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const diff = Math.floor((e.getTime() - s.getTime()) / 1000);
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;
    return `${mins}m ${secs}s`;
  };

  const statCards = [
    { label: 'Total Orders', value: orders.length, icon: ShoppingBag, color: 'from-slate-600 to-slate-700', iconBg: 'bg-slate-100 dark:bg-slate-700/50' },
    { label: 'Preparing', value: preparingOrders.length, icon: Package, color: 'from-amber-500 to-orange-600', iconBg: 'bg-amber-100 dark:bg-amber-900/30' },
    { label: 'Ready', value: readyOrders.length, icon: Truck, color: 'from-emerald-500 to-teal-600', iconBg: 'bg-emerald-100 dark:bg-emerald-900/30' },
    { label: 'Delivered', value: deliveredOrders.length, icon: CheckCircle2, color: 'from-blue-500 to-cyan-600', iconBg: 'bg-blue-100 dark:bg-blue-900/30' },
    { label: 'Cancelled', value: cancelledOrders.length, icon: XCircle, color: 'from-red-500 to-rose-600', iconBg: 'bg-red-100 dark:bg-red-900/30' },
    { label: "Today's Sales", value: `${todaySales.toFixed(0)}`, icon: DollarSign, color: 'from-green-500 to-emerald-600', iconBg: 'bg-green-100 dark:bg-green-900/30', isCurrency: true },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">Manager</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Session:</span>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">{sessionCode}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('dashboard')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${activeView === 'dashboard' ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveView('orders')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${activeView === 'orders' ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}
            >
              Orders
            </button>
            <button onClick={toggleDarkMode} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={() => { setRole(null); setSessionId(null); setSessionCode(null); }}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {activeView === 'dashboard' ? (
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {statCards.map((stat) => (
                <div key={stat.label} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
                  <div className={`w-10 h-10 rounded-xl ${stat.iconBg} flex items-center justify-center mb-3`}>
                    <stat.icon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Financial stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white shadow-xl shadow-green-500/20">
                <div className="flex items-center justify-between mb-3">
                  <DollarSign className="w-8 h-8 opacity-80" />
                  <span className="text-xs bg-white/20 px-2 py-1 rounded-lg">Today</span>
                </div>
                <p className="text-3xl font-bold">{todaySales.toFixed(2)}</p>
                <p className="text-sm opacity-80 mt-1">Daily Sales</p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl p-6 text-white shadow-xl shadow-blue-500/20">
                <div className="flex items-center justify-between mb-3">
                  <TrendingUp className="w-8 h-8 opacity-80" />
                  <span className="text-xs bg-white/20 px-2 py-1 rounded-lg">Week</span>
                </div>
                <p className="text-3xl font-bold">{weekSales.toFixed(2)}</p>
                <p className="text-sm opacity-80 mt-1">Weekly Sales</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-purple-500/20">
                <div className="flex items-center justify-between mb-3">
                  <TrendingUp className="w-8 h-8 opacity-80" />
                  <span className="text-xs bg-white/20 px-2 py-1 rounded-lg">Month</span>
                </div>
                <p className="text-3xl font-bold">{monthSales.toFixed(2)}</p>
                <p className="text-sm opacity-80 mt-1">Monthly Sales</p>
              </div>
            </div>

            {/* Average order value */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3 mb-2">
                <Hash className="w-5 h-5 text-slate-400" />
                <h3 className="font-bold text-slate-900 dark:text-white">Average Order Value</h3>
              </div>
              <p className="text-4xl font-bold text-slate-900 dark:text-white">{avgOrderValue.toFixed(2)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Based on {deliveredOrders.length} delivered orders</p>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Hourly orders */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-500" />
                  Hourly Orders & Sales
                </h3>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={hourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                    <XAxis dataKey="hour" tick={{ fontSize: 10, fill: darkMode ? '#94a3b8' : '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: darkMode ? '#94a3b8' : '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                        borderRadius: '12px',
                        color: darkMode ? '#f1f5f9' : '#0f172a',
                      }}
                    />
                    <Area type="monotone" dataKey="orders" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} name="Orders" />
                    <Area type="monotone" dataKey="sales" stroke="#10b981" fill="#10b981" fillOpacity={0.1} name="Sales" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Status distribution */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5 text-amber-500" />
                  Order Status Distribution
                </h3>
                {statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[280px] flex items-center justify-center text-slate-400 dark:text-slate-600">
                    No order data yet
                  </div>
                )}
              </div>

              {/* Top products */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Coffee className="w-5 h-5 text-amber-500" />
                  Top Products
                </h3>
                {topProducts.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={topProducts} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} />
                      <XAxis type="number" tick={{ fontSize: 10, fill: darkMode ? '#94a3b8' : '#64748b' }} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: darkMode ? '#94a3b8' : '#64748b' }} width={80} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                          border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                          borderRadius: '12px',
                          color: darkMode ? '#f1f5f9' : '#0f172a',
                        }}
                      />
                      <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Qty" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[280px] flex items-center justify-center text-slate-400 dark:text-slate-600">
                    No product data yet
                  </div>
                )}
              </div>

              {/* Top tables */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Hash className="w-5 h-5 text-blue-500" />
                  Top Tables
                </h3>
                {topTables.length > 0 ? (
                  <div className="space-y-3">
                    {topTables.map((t, i) => (
                      <div key={t.table} className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-400 w-5">{i + 1}</span>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-slate-900 dark:text-white">Table {t.table}</span>
                            <span className="text-sm text-slate-500">{t.count} orders</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all"
                              style={{ width: `${Math.min(100, (t.count / (topTables[0]?.count || 1)) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white w-20 text-right">{t.revenue.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-[280px] flex items-center justify-center text-slate-400 dark:text-slate-600">
                    No table data yet
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Orders tracking view */
          <div className="max-w-7xl mx-auto">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Order Tracking</h2>
            {orders.length === 0 ? (
              <div className="text-center text-slate-400 dark:text-slate-600 py-16">
                <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>No orders yet</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Order</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Table</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Items</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Total</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Status</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Created</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Prep Time</th>
                        <th className="text-left p-4 font-semibold text-slate-600 dark:text-slate-400">Delivery</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const statusStyles: Record<string, string> = {
                          preparing: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
                          ready: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
                          delivered: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
                          cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
                        };

                        return (
                          <tr key={order.id} className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="p-4 font-bold text-slate-900 dark:text-white">#{order.order_number}</td>
                            <td className="p-4 text-slate-600 dark:text-slate-300">{order.table_number}</td>
                            <td className="p-4 text-slate-600 dark:text-slate-300">
                              {order.order_items.map((i) => `${i.product_name} x${i.quantity}`).join(', ')}
                            </td>
                            <td className="p-4 font-semibold text-slate-900 dark:text-white">{order.total.toFixed(2)}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${statusStyles[order.status]}`}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500 dark:text-slate-400 text-xs">
                              {new Date(order.created_at).toLocaleTimeString()}
                            </td>
                            <td className="p-4 text-slate-500 dark:text-slate-400 text-xs">
                              {order.prepared_at ? getTimeDiff(order.created_at, order.prepared_at) : '-'}
                            </td>
                            <td className="p-4 text-slate-500 dark:text-slate-400 text-xs">
                              {order.delivered_at ? getTimeDiff(order.prepared_at || order.created_at, order.delivered_at) : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
