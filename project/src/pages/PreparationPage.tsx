import { useState, useCallback, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { useRealtimeOrders, playAlertSound, showNotification, useFetchOrders } from '../hooks/useRealtimeOrders';
import { supabase, OrderWithItems } from '../lib/supabase';
import {
  ChefHat, Sun, Moon, LogOut, Clock, CheckCircle2,
  Package, Truck, Bell
} from 'lucide-react';

export default function PreparationPage() {
  const { sessionId, sessionCode, darkMode, toggleDarkMode, setRole, setSessionId, setSessionCode } = useApp();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [notification, setNotification] = useState<{ title: string; body: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'preparing' | 'ready' | 'delivered'>('preparing');
  const fetchOrders = useFetchOrders(sessionId!);

  const onOrderChange = useCallback((order: OrderWithItems) => {
    setOrders((prev) => {
      const exists = prev.find((o) => o.id === order.id);
      if (exists) {
        return prev.map((o) => (o.id === order.id ? order : o));
      }
      return [order, ...prev];
    });

    if (order.status === 'preparing') {
      playAlertSound('new-order');
      showNotification('New Order!', `Table ${order.table_number} - Order #${order.order_number}`);
      setNotification({ title: 'New Order!', body: `Table ${order.table_number} - #${order.order_number}` });
      setTimeout(() => setNotification(null), 4000);
    }

    if (order.status === 'delivered') {
      playAlertSound('delivered');
    }
  }, []);

  useRealtimeOrders(sessionId!, onOrderChange);

  useEffect(() => {
    fetchOrders().then(setOrders);
  }, [fetchOrders]);

  const markReady = async (orderId: string) => {
    await supabase
      .from('orders')
      .update({ status: 'ready', prepared_at: new Date().toISOString() })
      .eq('id', orderId);
  };

  const filteredOrders = orders.filter((o) => o.status === activeTab);

  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const deliveredOrders = orders.filter((o) => o.status === 'delivered');

  const getTimeDiff = (start: string, end: string | null) => {
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const diff = Math.floor((e.getTime() - s.getTime()) / 1000);
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;
    return `${mins}m ${secs}s`;
  };

  const tabConfig = [
    { key: 'preparing' as const, label: 'Preparing', labelAr: 'قيد التهيئة', icon: Package, count: preparingOrders.length, color: 'text-amber-600', activeColor: 'bg-amber-500', badge: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' },
    { key: 'ready' as const, label: 'Ready', labelAr: 'جاهز للتوصيل', icon: Truck, count: readyOrders.length, color: 'text-emerald-600', activeColor: 'bg-emerald-500', badge: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
    { key: 'delivered' as const, label: 'Delivered', labelAr: 'تم التوصيل', icon: CheckCircle2, count: deliveredOrders.length, color: 'text-blue-600', activeColor: 'bg-blue-500', badge: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ChefHat className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">Kitchen</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Session:</span>
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded">{sessionCode}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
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

        {/* Tabs */}
        <div className="px-4 pb-3 flex gap-2">
          {tabConfig.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === tab.key
                  ? `${tab.activeColor} text-white shadow-lg`
                  : `bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700`
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-md text-xs font-bold ${
                activeTab === tab.key ? 'bg-white/20' : tab.badge
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </header>

      {/* Notification toast */}
      {notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div className="flex items-center gap-3 bg-amber-500 text-white px-6 py-3 rounded-xl shadow-xl shadow-amber-500/30">
            <Bell className="w-5 h-5 animate-pulse" />
            <div>
              <p className="font-bold text-sm">{notification.title}</p>
              <p className="text-xs opacity-90">{notification.body}</p>
            </div>
          </div>
        </div>
      )}

      {/* Orders grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-600">
            <Package className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg font-medium">
              {activeTab === 'preparing' ? 'No orders preparing' : activeTab === 'ready' ? 'No orders ready' : 'No delivered orders'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className={`bg-white dark:bg-slate-800 rounded-2xl border-2 transition-all duration-300 ${
                  activeTab === 'preparing'
                    ? 'border-amber-200 dark:border-amber-800/50 shadow-lg shadow-amber-500/5'
                    : activeTab === 'ready'
                    ? 'border-emerald-200 dark:border-emerald-800/50 shadow-lg shadow-emerald-500/5'
                    : 'border-blue-200 dark:border-blue-800/50'
                }`}
              >
                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-slate-900 dark:text-white">#{order.order_number}</span>
                      <span className="text-sm text-slate-500 dark:text-slate-400">Table {order.table_number}</span>
                    </div>
                    {activeTab === 'preparing' && (
                      <div className="flex items-center gap-1.5 text-amber-500">
                        <Clock className="w-4 h-4 animate-pulse" />
                        <span className="text-xs font-medium">{getTimeDiff(order.created_at, null)}</span>
                      </div>
                    )}
                    {activeTab === 'ready' && order.prepared_at && (
                      <div className="flex items-center gap-1.5 text-emerald-500">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs font-medium">{getTimeDiff(order.created_at, order.prepared_at)}</span>
                      </div>
                    )}
                    {activeTab === 'delivered' && order.delivered_at && (
                      <div className="flex items-center gap-1.5 text-blue-500">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs font-medium">{getTimeDiff(order.created_at, order.delivered_at)}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 mb-4">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-1.5 px-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center">
                            {item.quantity}
                          </span>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">{item.product_name}</span>
                        </div>
                        <span className="text-sm text-slate-600 dark:text-slate-400">{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700">
                    <span className="font-bold text-slate-900 dark:text-white">Total: {order.total.toFixed(2)}</span>
                    {activeTab === 'preparing' && (
                      <button
                        onClick={() => markReady(order.id)}
                        className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-bold shadow-lg shadow-emerald-500/25 hover:shadow-xl transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Mark Ready
                      </button>
                    )}
                  </div>

                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {new Date(order.created_at).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
