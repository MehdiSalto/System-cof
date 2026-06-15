import { useState, useCallback } from 'react';
import { useApp } from '../contexts/AppContext';
import { useRealtimeOrders, playAlertSound, showNotification } from '../hooks/useRealtimeOrders';
import { supabase, OrderWithItems } from '../lib/supabase';
import {
  Coffee, X, Plus, Minus, Send, Sun, Moon, LogOut,
  CheckCircle, Bell, ShoppingBag, Hash
} from 'lucide-react';

interface CartItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
}

export default function WaiterPage() {
  const { sessionId, sessionCode, categories, products, darkMode, toggleDarkMode, setRole, setSessionId, setSessionCode } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [tableNumber, setTableNumber] = useState<number>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sending, setSending] = useState(false);
  const [sentOrders, setSentOrders] = useState<OrderWithItems[]>([]);
  const [notification, setNotification] = useState<{ title: string; body: string } | null>(null);
  const [showOrders, setShowOrders] = useState(false);

  const onOrderChange = useCallback((order: OrderWithItems) => {
    setSentOrders((prev) => {
      const exists = prev.find((o) => o.id === order.id);
      if (exists) {
        return prev.map((o) => (o.id === order.id ? order : o));
      }
      return [order, ...prev];
    });

    if (order.status === 'ready') {
      playAlertSound('ready');
      showNotification('Order Ready!', `Table ${order.table_number} order is ready for delivery`);
      setNotification({ title: 'Order Ready!', body: `Table ${order.table_number} order is ready` });
      setTimeout(() => setNotification(null), 4000);
    }
  }, []);

  useRealtimeOrders(sessionId!, onOrderChange);

  // Fetch initial sent orders
  useState(() => {
    if (!sessionId) return;
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setSentOrders(data as OrderWithItems[]);
      });
  });

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.category_id === selectedCategory)
    : [];

  const addToCart = (product: typeof products[0]) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product_id: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product_id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const sendOrder = async () => {
    if (cart.length === 0 || !sessionId) return;
    setSending(true);

    try {
      // Get next order number
      const { data: lastOrder } = await supabase
        .from('orders')
        .select('order_number')
        .eq('session_id', sessionId)
        .order('order_number', { ascending: false })
        .limit(1)
        .single();

      const orderNumber = (lastOrder?.order_number || 0) + 1;

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          session_id: sessionId,
          order_number: orderNumber,
          table_number: tableNumber,
          status: 'preparing',
          total: cartTotal,
        })
        .select()
        .single();

      if (orderError || !order) {
        console.error('Error creating order:', orderError);
        setSending(false);
        return;
      }

      const { error: itemsError } = await supabase.from('order_items').insert(
        cart.map((item) => ({
          order_id: order.id,
          product_id: item.product_id,
          product_name: item.name,
          price: item.price,
          quantity: item.quantity,
        }))
      );

      if (itemsError) {
        console.error('Error creating order items:', itemsError);
        setSending(false);
        return;
      }

      setCart([]);
      playAlertSound('new-order');

      // Refresh sent orders
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (data) setSentOrders(data as OrderWithItems[]);
    } catch (err) {
      console.error('Error sending order:', err);
    }

    setSending(false);
  };

  const markDelivered = async (orderId: string) => {
    await supabase
      .from('orders')
      .update({ status: 'delivered', delivered_at: new Date().toISOString() })
      .eq('id', orderId);
  };

  const getCategoryIcon = (_icon: string | null) => {
    return <Coffee className="w-6 h-6" />;
  };

  const statusConfig: Record<string, { label: string; labelAr: string; color: string; bgColor: string }> = {
    preparing: { label: 'Preparing', labelAr: 'قيد التهيئة', color: 'text-amber-700 dark:text-amber-300', bgColor: 'bg-amber-100 dark:bg-amber-900/30' },
    ready: { label: 'Ready', labelAr: 'جاهز للتوصيل', color: 'text-emerald-700 dark:text-emerald-300', bgColor: 'bg-emerald-100 dark:bg-emerald-900/30' },
    delivered: { label: 'Delivered', labelAr: 'تم التوصيل', color: 'text-blue-700 dark:text-blue-300', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
    cancelled: { label: 'Cancelled', labelAr: 'ملغي', color: 'text-red-700 dark:text-red-300', bgColor: 'bg-red-100 dark:bg-red-900/30' },
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Coffee className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">CaféFlow</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Session:</span>
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded">{sessionCode}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowOrders(!showOrders)}
              className="relative p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {sentOrders.filter((o) => o.status === 'ready').length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 text-white text-xs flex items-center justify-center font-bold">
                  {sentOrders.filter((o) => o.status === 'ready').length}
                </span>
              )}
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

      {/* Notification toast */}
      {notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div className="flex items-center gap-3 bg-emerald-500 text-white px-6 py-3 rounded-xl shadow-xl shadow-emerald-500/30">
            <Bell className="w-5 h-5 animate-pulse" />
            <div>
              <p className="font-bold text-sm">{notification.title}</p>
              <p className="text-xs opacity-90">{notification.body}</p>
            </div>
            <button onClick={() => setNotification(null)} className="ml-2 opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left: Categories & Products */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Table selector */}
          <div className="px-4 py-3 bg-white/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Table:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTableNumber(t)}
                    className={`w-8 h-8 rounded-lg text-sm font-bold transition-all ${
                      tableNumber === t
                        ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category tabs */}
          {!showOrders ? (
            <>
              <div className="px-4 py-3 flex gap-2 overflow-x-auto scrollbar-hide">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                      selectedCategory === cat.id
                        ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700'
                    }`}
                  >
                    {getCategoryIcon(cat.icon)}
                    <span>{cat.name}</span>
                    {cat.name_ar && <span className="text-xs opacity-70" dir="rtl">{cat.name_ar}</span>}
                  </button>
                ))}
              </div>

              {/* Products grid */}
              <div className="flex-1 overflow-y-auto p-4">
                {selectedCategory ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {filteredProducts.map((product) => {
                      const inCart = cart.find((i) => i.product_id === product.id);
                      return (
                        <button
                          key={product.id}
                          onClick={() => addToCart(product)}
                          className="relative bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-lg transition-all duration-200 text-left group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Coffee className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                          </div>
                          <h3 className="font-semibold text-slate-900 dark:text-white text-sm leading-tight">{product.name}</h3>
                          {product.name_ar && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5" dir="rtl">{product.name_ar}</p>
                          )}
                          <p className="text-amber-600 dark:text-amber-400 font-bold mt-2">{product.price.toFixed(2)}</p>
                          {inCart && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-bold">
                              {inCart.quantity}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-600">
                    <Coffee className="w-16 h-16 mb-4 opacity-30" />
                    <p className="text-lg font-medium">Select a category</p>
                    <p className="text-sm" dir="rtl">اختر صنفاً لعرض المنتجات</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Sent Orders view */
            <div className="flex-1 overflow-y-auto p-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">My Orders</h2>
              {sentOrders.length === 0 ? (
                <div className="text-center text-slate-400 dark:text-slate-600 py-12">
                  <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No orders yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sentOrders.map((order) => {
                    const sc = statusConfig[order.status];
                    return (
                      <div key={order.id} className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold text-slate-900 dark:text-white">#{order.order_number}</span>
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${sc.bgColor} ${sc.color}`}>
                              {sc.label} / {sc.labelAr}
                            </span>
                          </div>
                          <span className="text-sm text-slate-500">Table {order.table_number}</span>
                        </div>
                        <div className="space-y-1.5 mb-3">
                          {order.order_items.map((item) => (
                            <div key={item.id} className="flex justify-between text-sm">
                              <span className="text-slate-600 dark:text-slate-300">{item.product_name} x{item.quantity}</span>
                              <span className="text-slate-900 dark:text-white font-medium">{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                          <span className="font-bold text-slate-900 dark:text-white">{order.total.toFixed(2)}</span>
                          {order.status === 'ready' && (
                            <button
                              onClick={() => markDelivered(order.id)}
                              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/25"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Delivered
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Cart / Order summary */}
        <div className="lg:w-96 bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-500" />
                Current Order
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Table</span>
                <span className="w-8 h-8 rounded-lg bg-amber-500 text-white text-sm font-bold flex items-center justify-center">{tableNumber}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-600">
                <ShoppingBag className="w-12 h-12 mb-3 opacity-30" />
                <p className="text-sm">Cart is empty</p>
                <p className="text-xs" dir="rtl">السلة فارغة</p>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div
                    key={item.product_id}
                    className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 flex items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-900 dark:text-white text-sm truncate">{item.name}</h4>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">{item.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQuantity(item.product_id, -1)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-red-50 hover:border-red-200 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:border-red-800 dark:hover:text-red-400 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-bold text-slate-900 dark:text-white text-sm">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.product_id, 1)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 dark:hover:bg-emerald-900/20 dark:hover:border-emerald-800 dark:hover:text-emerald-400 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white text-sm w-16 text-right">{(item.price * item.quantity).toFixed(2)}</span>
                    <button
                      onClick={() => removeFromCart(item.product_id)}
                      className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom summary */}
          {cart.length > 0 && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>Items</span>
                  <span>{cartItemCount}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                  <span>Total</span>
                  <span className="text-amber-600 dark:text-amber-400">{cartTotal.toFixed(2)}</span>
                </div>
              </div>
              <button
                onClick={sendOrder}
                disabled={sending}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-base shadow-xl shadow-amber-500/25 hover:shadow-2xl hover:shadow-amber-500/30 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {sending ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Send Order
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 z-40">
        <div className="flex items-center justify-around py-2">
          <button
            onClick={() => setShowOrders(false)}
            className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-lg transition-colors ${!showOrders ? 'text-amber-600' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Coffee className="w-5 h-5" />
            <span className="text-xs font-medium">Menu</span>
          </button>
          <button
            onClick={() => setShowOrders(true)}
            className={`relative flex flex-col items-center gap-1 px-4 py-1.5 rounded-lg transition-colors ${showOrders ? 'text-amber-600' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <ShoppingBag className="w-5 h-5" />
            {sentOrders.filter((o) => o.status === 'ready').length > 0 && (
              <span className="absolute top-0 right-2 w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] flex items-center justify-center font-bold">
                {sentOrders.filter((o) => o.status === 'ready').length}
              </span>
            )}
            <span className="text-xs font-medium">Orders</span>
          </button>
        </div>
      </div>
    </div>
  );
}
