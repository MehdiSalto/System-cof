import { useState, useEffect, useRef, useCallback } from "react";

// ─── MENU DATA ──────────────────────────────────────────────
const MENU = {
  "قهوة": {
    emoji: "☕",
    gradient: "from-amber-900 to-amber-700",
    ring: "ring-amber-500",
    items: [
      { id: "esp", name: "إسبريسو", price: 8 },
      { id: "noi", name: "نواصيت", price: 10 },
      { id: "cap", name: "كابتشينو", price: 15 },
      { id: "lat", name: "لاتي", price: 15 },
      { id: "cfl", name: "قهوة بالحليب", price: 12 },
      { id: "dep", name: "إسبريسو مزدوج", price: 14 },
    ]
  },
  "أتاي": {
    emoji: "🍵",
    gradient: "from-green-900 to-green-700",
    ring: "ring-green-500",
    items: [
      { id: "atan", name: "أتاي بالنعناع", price: 10 },
      { id: "atar", name: "شاي أحمر", price: 10 },
      { id: "atag", name: "شاي أخضر", price: 10 },
      { id: "ataz", name: "أتاي بالزنجبيل", price: 12 },
    ]
  },
  "عصائر": {
    emoji: "🥤",
    gradient: "from-orange-900 to-orange-700",
    ring: "ring-orange-500",
    items: [
      { id: "jbo", name: "عصير برتقال", price: 15 },
      { id: "jap", name: "عصير تفاح", price: 15 },
      { id: "jli", name: "عصير ليمون", price: 12 },
      { id: "jfr", name: "عصير فراولة", price: 18 },
      { id: "jav", name: "عصير أفوكادو", price: 22 },
    ]
  },
  "سندويش": {
    emoji: "🥪",
    gradient: "from-yellow-900 to-yellow-700",
    ring: "ring-yellow-500",
    items: [
      { id: "skf", name: "كفتة", price: 20 },
      { id: "sdj", name: "دجاج", price: 22 },
      { id: "stn", name: "تونة", price: 18 },
      { id: "sfr", name: "فروماج", price: 15 },
      { id: "skb", name: "كباب", price: 25 },
    ]
  },
  "حلويات": {
    emoji: "🍰",
    gradient: "from-pink-900 to-pink-700",
    ring: "ring-pink-500",
    items: [
      { id: "crs", name: "كروسون", price: 8 },
      { id: "cck", name: "كيك شوكولا", price: 12 },
      { id: "mfn", name: "مافان", price: 10 },
      { id: "pnc", name: "بان شوكولا", price: 10 },
      { id: "mlf", name: "ميلفوي", price: 14 },
    ]
  },
  "مشروبات": {
    emoji: "🧊",
    gradient: "from-blue-900 to-blue-700",
    ring: "ring-blue-500",
    items: [
      { id: "eau", name: "ماء معدني", price: 5 },
      { id: "sod", name: "سودا", price: 8 },
      { id: "msh", name: "ميلك شيك", price: 20 },
      { id: "frp", name: "فرابوتشينو", price: 22 },
      { id: "jus", name: "ريد بول", price: 18 },
    ]
  },
};

// ─── HELPERS ────────────────────────────────────────────────
const genCode = () => Math.floor(1000 + Math.random() * 9000).toString();
const genId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
const tsNow = () => new Date().toISOString();

const fmtTime = (iso) =>
  new Date(iso).toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" });
const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("ar-MA", { day: "2-digit", month: "long" });
const fmtDT = (iso) => `${fmtDate(iso)} - ${fmtTime(iso)}`;

// ─── STORAGE ────────────────────────────────────────────────
const LS_ORDERS = "maqha_orders_v2";
const LS_EVT = "maqha_event_v2";

const getOrders = () => {
  try { return JSON.parse(localStorage.getItem(LS_ORDERS) || "[]"); } catch { return []; }
};
const saveOrders = (o) => localStorage.setItem(LS_ORDERS, JSON.stringify(o));

const broadcast = (type, payload) => {
  const e = { type, payload, ts: Date.now() };
  localStorage.setItem(LS_EVT, JSON.stringify(e));
  window.dispatchEvent(new CustomEvent("maqha_internal", { detail: e }));
};

// ─── SOUND ──────────────────────────────────────────────────
const beep = (type) => {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const sequences = {
      new_order: [{ f: 880, t: 0 }, { f: 1100, t: 0.18 }, { f: 880, t: 0.36 }],
      order_ready: [{ f: 660, t: 0 }, { f: 880, t: 0.15 }, { f: 1100, t: 0.3 }, { f: 1320, t: 0.45 }],
    };
    (sequences[type] || sequences.new_order).forEach(({ f, t }) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      o.frequency.value = f;
      o.type = "sine";
      const ct = ac.currentTime + t;
      g.gain.setValueAtTime(0, ct);
      g.gain.linearRampToValueAtTime(0.25, ct + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, ct + 0.13);
      o.start(ct); o.stop(ct + 0.15);
    });
  } catch (_) {}
};

// ─── HOOK: Listen to events (cross-tab + same-tab) ──────────
function useCafeEvents(handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const internal = (e) => ref.current(e.detail);
    const storage = (e) => {
      if (e.key === LS_EVT) {
        try { ref.current(JSON.parse(e.newValue)); } catch (_) {}
      }
    };
    window.addEventListener("maqha_internal", internal);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener("maqha_internal", internal);
      window.removeEventListener("storage", storage);
    };
  }, []);
}

// ═══════════════════════════════════════════════════════════
//  ROOT
// ═══════════════════════════════════════════════════════════
export default function App() {
  const [screen, setScreen] = useState("home");
  return (
    <div
      className="min-h-screen bg-[#0d0d0d] text-white"
      dir="rtl"
      style={{ fontFamily: "'Segoe UI', Tahoma, sans-serif" }}
    >
      {screen === "home"    && <HomeScreen    onSelect={setScreen} />}
      {screen === "waiter"  && <WaiterScreen  onBack={() => setScreen("home")} />}
      {screen === "barista" && <BaristaScreen onBack={() => setScreen("home")} />}
      {screen === "manager" && <ManagerScreen onBack={() => setScreen("home")} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  HOME
// ═══════════════════════════════════════════════════════════
function HomeScreen({ onSelect }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 gap-6">
      {/* Logo */}
      <div className="text-center mb-2">
        <div
          className="text-7xl mb-4"
          style={{ filter: "drop-shadow(0 0 24px rgba(251,191,36,0.4))" }}
        >☕</div>
        <h1
          className="text-4xl font-black tracking-tight mb-1"
          style={{
            background: "linear-gradient(135deg, #f59e0b, #fcd34d)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
          }}
        >
          نظام إدارة المقهى
        </h1>
        <p className="text-[#555] text-sm mt-1">اختر دورك للدخول إلى النظام</p>
      </div>

      {/* Role buttons */}
      {[
        {
          id: "waiter", icon: "🧾",
          title: "الشخص الأول",
          sub: "جمع وإرسال الطلبيات",
          from: "#78350f", to: "#92400e", ring: "#f59e0b",
        },
        {
          id: "barista", icon: "👨‍🍳",
          title: "الشخص الثاني",
          sub: "استقبال وتهيئة الطلبيات",
          from: "#1e3a5f", to: "#1d4ed8", ring: "#3b82f6",
        },
        {
          id: "manager", icon: "📊",
          title: "المدير",
          sub: "الإشراف والإحصائيات",
          from: "#14532d", to: "#166534", ring: "#22c55e",
        },
      ].map((r) => (
        <button
          key={r.id}
          onClick={() => onSelect(r.id)}
          className="w-full max-w-xs rounded-2xl p-5 flex items-center gap-4 transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: `linear-gradient(135deg, ${r.from}, ${r.to})`,
            boxShadow: `0 0 0 1px ${r.ring}33, 0 8px 32px ${r.ring}22`,
          }}
        >
          <span className="text-4xl">{r.icon}</span>
          <div className="text-right">
            <div className="font-bold text-lg">{r.title}</div>
            <div className="text-xs opacity-70 mt-0.5">{r.sub}</div>
          </div>
          <span className="mr-auto text-white/40 text-xl">←</span>
        </button>
      ))}

      <p className="text-[#333] text-xs mt-4">
        افتح كل دور في تاب مختلف للتجربة الكاملة
      </p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  WAITER – Person 1
// ═══════════════════════════════════════════════════════════
function WaiterScreen({ onBack }) {
  const [code] = useState(genCode);
  const [activeCategory, setActiveCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [tableNo, setTableNo] = useState("1");
  const [allSentOrders, setAllSentOrders] = useState([]);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((msg, color = "#22c55e") => {
    const id = genId();
    setToasts((p) => [...p, { id, msg, color }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  }, []);

  useCafeEvents(useCallback((evt) => {
    if (evt.type === "order_preparing" && evt.payload?.waiterId === code) {
      beep("order_ready");
      addToast(`🍳 طلبية الطاولة ${evt.payload.tableNo} جاهزة للتوصيل!`, "#3b82f6");
      setAllSentOrders((p) =>
        p.map((o) => o.id === evt.payload.orderId ? { ...o, status: "preparing" } : o)
      );
    }
    if (evt.type === "order_delivered" && evt.payload?.waiterId === code) {
      addToast(`✅ تم توصيل طلبية الطاولة ${evt.payload.tableNo}`, "#22c55e");
      setAllSentOrders((p) =>
        p.map((o) => o.id === evt.payload.orderId ? { ...o, status: "delivered" } : o)
      );
    }
  }, [code, addToast]));

  const addItem = (item, cat) => {
    setCart((p) => {
      const ex = p.find((i) => i.id === item.id);
      if (ex) return p.map((i) => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
      return [...p, { ...item, qty: 1, cat }];
    });
    setActiveCategory(null);
  };

  const changeQty = (id, d) =>
    setCart((p) => p.map((i) => i.id === id ? { ...i, qty: i.qty + d } : i).filter((i) => i.qty > 0));

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const sendOrder = () => {
    if (!cart.length) return;
    const order = {
      id: genId(), waiterId: code, tableNo,
      items: [...cart], total, status: "pending",
      createdAt: tsNow(), updatedAt: tsNow(),
    };
    const orders = getOrders();
    orders.push(order);
    saveOrders(orders);
    broadcast("new_order", order);
    setAllSentOrders((p) => [...p, order]);
    setCart([]);
    addToast("✈️ تم إرسال الطلبية!");
  };

  // Per-table summary (active orders)
  const tableSummary = {};
  allSentOrders.filter((o) => o.status !== "delivered").forEach((o) => {
    if (!tableSummary[o.tableNo]) tableSummary[o.tableNo] = { count: 0, total: 0, statuses: [] };
    tableSummary[o.tableNo].count += o.items.reduce((s, i) => s + i.qty, 0);
    tableSummary[o.tableNo].total += o.total;
    tableSummary[o.tableNo].statuses.push(o.status);
  });

  const STATUS_LABEL = { pending: "⏳", preparing: "🍳", delivered: "✅" };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* HEADER */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ background: "linear-gradient(135deg, #78350f, #b45309)" }}
      >
        <button onClick={onBack} className="text-white/60 hover:text-white text-sm transition-colors">
          ← رجوع
        </button>
        <div className="font-bold text-base">🧾 الطلبيات</div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-white/50">كودك</span>
          <span
            className="font-mono font-black text-xl leading-none"
            style={{ color: "#fde68a", letterSpacing: "0.15em" }}
          >{code}</span>
        </div>
      </div>

      {/* TOASTS */}
      <div className="fixed top-16 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="px-4 py-2 rounded-xl text-sm font-bold shadow-xl transition-all"
            style={{ background: t.color, color: "#fff" }}
          >{t.msg}</div>
        ))}
      </div>

      {/* TABLE SELECTOR */}
      <div className="shrink-0 bg-[#141414] border-b border-[#222] px-4 py-2 flex items-center gap-3">
        <span className="text-[#666] text-sm shrink-0">🪑 الطاولة</span>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {["1","2","3","4","5","6","7","8","9","10"].map((t) => (
            <button
              key={t}
              onClick={() => setTableNo(t)}
              className="shrink-0 w-8 h-8 rounded-full text-sm font-bold transition-all"
              style={
                tableNo === t
                  ? { background: "#f59e0b", color: "#000" }
                  : { background: "#1f1f1f", color: "#888" }
              }
            >{t}</button>
          ))}
        </div>
      </div>

      {/* CATEGORIES */}
      <div className="shrink-0 bg-[#0d0d0d] border-b border-[#222] px-3 py-2 flex gap-2 overflow-x-auto">
        {Object.entries(MENU).map(([cat, data]) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
            className="shrink-0 flex flex-col items-center px-3 py-2 rounded-xl transition-all text-xs"
            style={
              activeCategory === cat
                ? { background: "#f59e0b22", border: "1px solid #f59e0b", color: "#fcd34d" }
                : { background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#888" }
            }
          >
            <span className="text-xl">{data.emoji}</span>
            <span className="mt-0.5">{cat}</span>
          </button>
        ))}
      </div>

      {/* SUBMENU */}
      {activeCategory && (
        <div className="shrink-0 bg-[#111] border-b border-[#222] p-3">
          <div className="text-xs text-[#666] mb-2">{MENU[activeCategory].emoji} {activeCategory}</div>
          <div className="grid grid-cols-2 gap-2">
            {MENU[activeCategory].items.map((item) => (
              <button
                key={item.id}
                onClick={() => addItem(item, activeCategory)}
                className="flex justify-between items-center p-3 rounded-xl transition-all active:scale-95"
                style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
              >
                <span className="text-sm font-medium">{item.name}</span>
                <span className="text-sm font-bold" style={{ color: "#f59e0b" }}>{item.price} د</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* CART */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {cart.length === 0 ? (
          <div className="text-center pt-12 text-[#333]">
            <div className="text-5xl mb-3">🛒</div>
            <p className="text-sm">اختر من القائمة لإضافة طلبية للطاولة {tableNo}</p>
          </div>
        ) : (
          <>
            <div className="text-xs text-[#555] mb-1">📋 طلبية الطاولة {tableNo}</div>
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-xl"
                style={{ background: "#161616", border: "1px solid #252525" }}
              >
                <div className="flex-1">
                  <div className="text-sm font-medium">{item.name}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#f59e0b" }}>
                    {item.price} × {item.qty} = {item.price * item.qty} د
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => changeQty(item.id, -1)}
                    className="w-7 h-7 rounded-full text-sm font-bold transition-colors"
                    style={{ background: "#2a1010", color: "#f87171" }}
                  >−</button>
                  <span className="w-6 text-center font-bold text-sm">{item.qty}</span>
                  <button
                    onClick={() => changeQty(item.id, 1)}
                    className="w-7 h-7 rounded-full text-sm font-bold transition-colors"
                    style={{ background: "#0f2a0f", color: "#4ade80" }}
                  >+</button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* BOTTOM: Table summary + Send */}
      <div
        className="shrink-0 border-t"
        style={{ background: "#0d0d0d", borderColor: "#1e1e1e" }}
      >
        {/* Table bills */}
        {Object.keys(tableSummary).length > 0 && (
          <div className="px-3 pt-2 pb-1 flex gap-2 overflow-x-auto">
            {Object.entries(tableSummary).map(([tbl, info]) => {
              const isReady = info.statuses.includes("preparing");
              return (
                <div
                  key={tbl}
                  className="shrink-0 px-3 py-1.5 rounded-xl text-xs"
                  style={{
                    background: isReady ? "#0f2a1a" : "#1a1a1a",
                    border: `1px solid ${isReady ? "#22c55e44" : "#2a2a2a"}`,
                  }}
                >
                  <span style={{ color: "#f59e0b" }}>ط{tbl}</span>
                  <span className="text-[#555] mx-1">·</span>
                  <span className="text-[#888]">{info.count} ص</span>
                  <span className="text-[#555] mx-1">·</span>
                  <span style={{ color: isReady ? "#22c55e" : "#fff" }}>{info.total} د</span>
                  {isReady && <span className="mr-1">🍳</span>}
                </div>
              );
            })}
          </div>
        )}

        {/* Send bar */}
        <div className="flex items-center gap-3 px-3 py-3">
          <div className="flex-1">
            <div className="text-[10px] text-[#555]">مجموع الطاولة {tableNo}</div>
            <div className="text-2xl font-black leading-none" style={{ color: "#f59e0b" }}>
              {total} <span className="text-base font-normal text-[#666]">درهم</span>
            </div>
          </div>
          <button
            onClick={sendOrder}
            disabled={!cart.length}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-base transition-all active:scale-95"
            style={
              cart.length
                ? { background: "linear-gradient(135deg, #b45309, #f59e0b)", color: "#000" }
                : { background: "#1a1a1a", color: "#333" }
            }
          >
            إرسال <span>✈️</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  BARISTA – Person 2
// ═══════════════════════════════════════════════════════════
function BaristaScreen({ onBack }) {
  const [inputCode, setInputCode] = useState("");
  const [connectedCode, setConnectedCode] = useState(null);
  const [orders, setOrders] = useState([]);
  const [flash, setFlash] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((msg, color = "#f59e0b") => {
    const id = genId();
    setToasts((p) => [...p, { id, msg, color }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 5000);
  }, []);

  const reload = useCallback((wCode) => {
    const all = getOrders();
    setOrders(all.filter((o) => o.waiterId === wCode));
  }, []);

  useCafeEvents(useCallback((evt) => {
    if (!connectedCode) return;
    if (evt.type === "new_order" && evt.payload?.waiterId === connectedCode) {
      beep("new_order");
      setFlash(true);
      setTimeout(() => setFlash(false), 1500);
      addToast(`🔔 طلبية جديدة — الطاولة ${evt.payload.tableNo}!`);
      reload(connectedCode);
    }
  }, [connectedCode, reload, addToast]));

  useEffect(() => {
    if (connectedCode) reload(connectedCode);
  }, [connectedCode, reload]);

  const connect = () => {
    if (inputCode.length === 4) setConnectedCode(inputCode);
  };

  const updateStatus = (orderId, newStatus) => {
    const all = getOrders();
    const updated = all.map((o) =>
      o.id === orderId ? { ...o, status: newStatus, updatedAt: tsNow() } : o
    );
    saveOrders(updated);

    const order = all.find((o) => o.id === orderId);
    if (order) {
      broadcast(
        newStatus === "preparing" ? "order_preparing" : "order_delivered",
        { orderId, waiterId: order.waiterId, tableNo: order.tableNo }
      );
    }
    if (connectedCode) reload(connectedCode);

    if (newStatus === "preparing") {
      addToast(`🍳 في طور التهيئة — الطاولة ${order?.tableNo}`, "#3b82f6");
    } else {
      addToast(`✅ تم التوصيل — الطاولة ${order?.tableNo}`, "#22c55e");
    }
  };

  // ── CODE ENTRY ──
  if (!connectedCode) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <button onClick={onBack} className="self-start text-[#555] mb-8 text-sm">← رجوع</button>
        <div className="text-6xl mb-5">👨‍🍳</div>
        <h2 className="text-2xl font-bold mb-1">تهيئة الطلبيات</h2>
        <p className="text-[#555] text-sm mb-8 text-center max-w-xs">
          أدخل الكود المكون من 4 أرقام الخاص بالشخص الأول لبدء استقبال الطلبيات
        </p>
        <div className="w-full max-w-xs space-y-3">
          <input
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            onKeyDown={(e) => e.key === "Enter" && connect()}
            placeholder="• • • •"
            className="w-full rounded-2xl p-4 text-center text-4xl font-black tracking-[0.4em] outline-none transition-all"
            style={{
              background: "#141414", border: "2px solid #2a2a2a", color: "#fcd34d",
            }}
          />
          <button
            onClick={connect}
            disabled={inputCode.length !== 4}
            className="w-full rounded-2xl p-4 font-bold text-base transition-all"
            style={
              inputCode.length === 4
                ? { background: "linear-gradient(135deg, #1e3a5f, #2563eb)", color: "#fff" }
                : { background: "#1a1a1a", color: "#333" }
            }
          >
            دخول ✓
          </button>
        </div>
      </div>
    );
  }

  const pending   = orders.filter((o) => o.status === "pending");
  const preparing = orders.filter((o) => o.status === "preparing");
  const delivered = orders.filter((o) => o.status === "delivered");

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* HEADER */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0 transition-colors duration-300"
        style={{
          background: flash
            ? "linear-gradient(135deg, #1e3a8a, #2563eb)"
            : "linear-gradient(135deg, #1e3a5f, #1e40af)",
        }}
      >
        <button onClick={() => setConnectedCode(null)} className="text-white/60 hover:text-white text-sm">
          ← خروج
        </button>
        <div className="flex items-center gap-2 font-bold">
          {flash && <span className="animate-bounce">🔔</span>}
          👨‍🍳 لوحة التهيئة
        </div>
        <div className="text-xs text-blue-200/60">
          كود: <strong className="text-blue-200">{connectedCode}</strong>
        </div>
      </div>

      {/* TOASTS */}
      <div className="fixed top-16 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="px-4 py-2 rounded-xl text-sm font-bold shadow-xl"
            style={{ background: t.color, color: "#fff" }}
          >{t.msg}</div>
        ))}
      </div>

      {/* STATS BAR */}
      <div
        className="shrink-0 grid grid-cols-3 divide-x divide-[#1a1a1a]"
        style={{ background: "#0d0d0d", borderBottom: "1px solid #1e1e1e" }}
      >
        {[
          { label: "انتظار", count: pending.length,   color: "#f59e0b" },
          { label: "تهيئة", count: preparing.length,  color: "#3b82f6" },
          { label: "توصيل", count: delivered.length,  color: "#22c55e" },
        ].map((s) => (
          <div key={s.label} className="text-center py-2">
            <div className="font-black text-xl" style={{ color: s.color }}>{s.count}</div>
            <div className="text-[10px] text-[#555]">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ORDERS */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {orders.length === 0 && (
          <div className="text-center pt-16 text-[#333]">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-sm">في انتظار الطلبيات من الشخص الأول...</p>
          </div>
        )}

        {/* Pending */}
        {pending.length > 0 && (
          <Section title="🔔 في الانتظار" count={pending.length} color="#f59e0b">
            {pending.map((o) => (
              <OrderCard
                key={o.id} order={o}
                action={{
                  label: "تمرير لخانة التهيئة ←",
                  style: { background: "linear-gradient(135deg, #78350f, #b45309)", color: "#fff" },
                  fn: () => updateStatus(o.id, "preparing"),
                }}
                borderColor="#f59e0b33"
              />
            ))}
          </Section>
        )}

        {/* Preparing */}
        {preparing.length > 0 && (
          <Section title="⚙️ في طور التهيئة" count={preparing.length} color="#3b82f6">
            {preparing.map((o) => (
              <OrderCard
                key={o.id} order={o}
                action={{
                  label: "✅ تم التوصيل بنجاح",
                  style: { background: "linear-gradient(135deg, #14532d, #16a34a)", color: "#fff" },
                  fn: () => updateStatus(o.id, "delivered"),
                }}
                borderColor="#3b82f633"
              />
            ))}
          </Section>
        )}

        {/* Delivered */}
        {delivered.length > 0 && (
          <Section title="✅ تم التوصيل" count={delivered.length} color="#555">
            {delivered.slice(-5).reverse().map((o) => (
              <OrderCard key={o.id} order={o} done borderColor="#1a1a1a" />
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, count, color, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="font-bold text-sm" style={{ color }}>{title}</span>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: `${color}22`, color }}
        >{count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function OrderCard({ order, action, done, borderColor }) {
  return (
    <div
      className="rounded-2xl p-4 transition-all"
      style={{ background: "#111", border: `1px solid ${borderColor}` }}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="font-bold text-lg">🪑 طاولة {order.tableNo}</div>
          <div className="text-[10px] text-[#444] mt-0.5">{fmtDT(order.createdAt)}</div>
        </div>
        <div className="text-right">
          <div className="font-black text-lg" style={{ color: "#f59e0b" }}>{order.total} د</div>
          <div className="text-[10px] text-[#444]">{order.items.reduce((s, i) => s + i.qty, 0)} منتج</div>
        </div>
      </div>

      <div className="space-y-1 mb-3">
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between text-sm">
            <span className="text-[#888]">{item.name} × {item.qty}</span>
            <span className="text-[#555]">{item.price * item.qty} د</span>
          </div>
        ))}
      </div>

      {action && !done && (
        <button
          onClick={action.fn}
          className="w-full py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95"
          style={action.style}
        >{action.label}</button>
      )}

      {done && (
        <div className="text-center text-sm font-bold" style={{ color: "#22c55e" }}>
          ✅ تم التوصيل — {fmtTime(order.updatedAt)}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MANAGER – Person 3
// ═══════════════════════════════════════════════════════════
function ManagerScreen({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("overview"); // 'overview' | 'orders'

  const refresh = useCallback(() => setOrders(getOrders()), []);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 5000);
    return () => clearInterval(iv);
  }, [refresh]);

  useCafeEvents(useCallback(() => refresh(), [refresh]));

  const today = new Date().toDateString();
  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === today);

  const revenue     = todayOrders.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0);
  const pending_rev = todayOrders.filter((o) => o.status !== "delivered").reduce((s, o) => s + o.total, 0);
  const byStatus    = {
    pending:   orders.filter((o) => o.status === "pending").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
  };

  // Top products
  const productMap = {};
  todayOrders.forEach((o) => o.items.forEach((i) => {
    productMap[i.name] = (productMap[i.name] || 0) + i.qty;
  }));
  const topProducts = Object.entries(productMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Revenue by hour
  const hourlyRevenue = {};
  todayOrders.filter((o) => o.status === "delivered").forEach((o) => {
    const h = new Date(o.createdAt).getHours();
    hourlyRevenue[h] = (hourlyRevenue[h] || 0) + o.total;
  });

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* HEADER */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ background: "linear-gradient(135deg, #14532d, #166534)" }}
      >
        <button onClick={onBack} className="text-white/60 hover:text-white text-sm">← رجوع</button>
        <div className="font-bold">📊 لوحة المدير</div>
        <button
          onClick={refresh}
          className="text-xs px-2 py-1 rounded-lg text-green-200/70 hover:text-green-200 transition-colors"
          style={{ background: "#14532d" }}
        >🔄 تحديث</button>
      </div>

      {/* TABS */}
      <div
        className="shrink-0 flex border-b"
        style={{ background: "#0d0d0d", borderColor: "#1e1e1e" }}
      >
        {[["overview", "نظرة عامة"], ["orders", "سجل الطلبيات"]].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex-1 py-3 text-sm font-bold transition-colors"
            style={
              tab === id
                ? { color: "#22c55e", borderBottom: "2px solid #22c55e" }
                : { color: "#555" }
            }
          >{label}</button>
        ))}
      </div>

      {/* CONTENT */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === "overview" && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3">
              <KpiCard icon="💰" label="الإيراد اليومي"    value={`${revenue} د`}    color="#22c55e" bg="#0f2a0f" />
              <KpiCard icon="⏳" label="إيراد منتظر"       value={`${pending_rev} د`} color="#f59e0b" bg="#2a1f0a" />
              <KpiCard icon="📋" label="طلبيات اليوم"     value={todayOrders.length}  color="#3b82f6" bg="#0f1e2a" />
              <KpiCard icon="✅" label="تم التوصيل"        value={byStatus.delivered}  color="#a78bfa" bg="#1a0f2a" />
            </div>

            {/* Live status */}
            <div
              className="rounded-2xl p-4"
              style={{ background: "#111", border: "1px solid #1e1e1e" }}
            >
              <div className="font-bold text-sm text-[#888] mb-3">📡 الحالة الآنية</div>
              <div className="space-y-2.5">
                {[
                  { label: "في الانتظار",  n: byStatus.pending,   c: "#f59e0b" },
                  { label: "في التهيئة",   n: byStatus.preparing, c: "#3b82f6" },
                  { label: "تم التوصيل",   n: byStatus.delivered, c: "#22c55e" },
                ].map((s) => {
                  const total_n = byStatus.pending + byStatus.preparing + byStatus.delivered || 1;
                  return (
                    <div key={s.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span style={{ color: s.c }}>{s.label}</span>
                        <span className="text-[#555]">{s.n} طلبية</span>
                      </div>
                      <div className="h-1.5 rounded-full" style={{ background: "#1e1e1e" }}>
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${(s.n / total_n) * 100}%`, background: s.c }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top products */}
            {topProducts.length > 0 && (
              <div
                className="rounded-2xl p-4"
                style={{ background: "#111", border: "1px solid #1e1e1e" }}
              >
                <div className="font-bold text-sm text-[#888] mb-3">🏆 أكثر المنتجات طلباً</div>
                <div className="space-y-2">
                  {topProducts.map(([name, qty], idx) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className="text-[#333] font-black text-sm w-5">
                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`}
                      </span>
                      <span className="flex-1 text-sm">{name}</span>
                      <span className="text-xs font-bold" style={{ color: "#f59e0b" }}>{qty} طلب</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hourly revenue */}
            {Object.keys(hourlyRevenue).length > 0 && (
              <div
                className="rounded-2xl p-4"
                style={{ background: "#111", border: "1px solid #1e1e1e" }}
              >
                <div className="font-bold text-sm text-[#888] mb-3">⏱ الإيراد بالساعة</div>
                <div className="space-y-1.5">
                  {Object.entries(hourlyRevenue).sort((a, b) => +a[0] - +b[0]).map(([h, rev]) => {
                    const maxRev = Math.max(...Object.values(hourlyRevenue));
                    return (
                      <div key={h} className="flex items-center gap-2">
                        <span className="text-[#555] text-xs w-10">{h}:00</span>
                        <div className="flex-1 h-4 rounded" style={{ background: "#1a1a1a" }}>
                          <div
                            className="h-full rounded transition-all"
                            style={{
                              width: `${(rev / maxRev) * 100}%`,
                              background: "linear-gradient(90deg, #14532d, #22c55e)",
                            }}
                          />
                        </div>
                        <span className="text-xs font-bold" style={{ color: "#22c55e" }}>{rev} د</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {tab === "orders" && (
          <div className="space-y-2">
            <div className="text-xs text-[#555] mb-1">
              {todayOrders.length} طلبية اليوم · {fmtDate(tsNow())}
            </div>
            {todayOrders.length === 0 ? (
              <div className="text-center pt-12 text-[#333]">
                <div className="text-5xl mb-3">📭</div>
                <p className="text-sm">لا توجد طلبيات اليوم بعد</p>
              </div>
            ) : (
              [...todayOrders].reverse().map((o) => {
                const sc = o.status === "delivered" ? "#22c55e"
                         : o.status === "preparing" ? "#3b82f6" : "#f59e0b";
                const sl = o.status === "delivered" ? "✅ تم التوصيل"
                         : o.status === "preparing" ? "⚙️ تهيئة" : "⏳ انتظار";
                return (
                  <div
                    key={o.id}
                    className="rounded-xl p-3"
                    style={{ background: "#111", border: `1px solid ${sc}22` }}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">🪑 ط {o.tableNo}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{ background: `${sc}22`, color: sc }}>{sl}</span>
                      </div>
                      <span className="font-black" style={{ color: "#f59e0b" }}>{o.total} د</span>
                    </div>
                    <div className="text-[10px] text-[#444]">
                      {fmtDT(o.createdAt)} · {o.items.length} صنف · {o.items.reduce((s, i) => s + i.qty, 0)} قطعة
                    </div>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {o.items.map((item, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-1.5 py-0.5 rounded"
                          style={{ background: "#1a1a1a", color: "#888" }}
                        >{item.name}×{item.qty}</span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, color, bg }) {
  return (
    <div
      className="rounded-2xl p-4"
      style={{ background: bg, border: `1px solid ${color}22` }}
    >
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-black leading-tight" style={{ color }}>{value}</div>
      <div className="text-[11px] text-[#555] mt-1">{label}</div>
    </div>
  );
}
