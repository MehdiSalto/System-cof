import { useApp } from '../contexts/AppContext';
import { Coffee, ChefHat, BarChart3, Sun, Moon } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function RoleSelection() {
  const { darkMode, toggleDarkMode, setRole, setSessionId, setSessionCode } = useApp();

  const handleWaiterLogin = async () => {
    const { data, error } = await supabase
      .from('sessions')
      .insert({})
      .select()
      .single();

    if (error) {
      console.error('Error creating session:', error);
      return;
    }

    // Seed categories and products for this new session
    const seedData = await supabase.from('sessions').select('id').eq('code', 'CAFE01').single();
    if (seedData.data) {
      const { data: cats } = await supabase.from('categories').select('*').eq('session_id', seedData.data.id);
      if (cats) {
        for (const cat of cats) {
          const { data: newCat } = await supabase.from('categories').insert({
            session_id: data.id,
            name: cat.name,
            name_ar: cat.name_ar,
            icon: cat.icon,
            sort_order: cat.sort_order,
          }).select().single();

          if (newCat) {
            const { data: prods } = await supabase.from('products').select('*').eq('category_id', cat.id);
            if (prods) {
              await supabase.from('products').insert(
                prods.map((p) => ({
                  category_id: newCat.id,
                  name: p.name,
                  name_ar: p.name_ar,
                  price: p.price,
                  image_url: p.image_url,
                  is_available: p.is_available,
                }))
              );
            }
          }
        }
      }
    }

    setSessionId(data.id);
    setSessionCode(data.code);
    setRole('waiter');
  };

  const roles = [
    {
      id: 'waiter' as const,
      title: 'Waiter / Cashier',
      titleAr: 'نادل / كاشير',
      description: 'Take orders and manage billing',
      descAr: 'أخذ الطلبات وإدارة الفواتير',
      icon: Coffee,
      color: 'from-amber-500 to-orange-600',
      hoverColor: 'hover:shadow-amber-500/25',
      onClick: handleWaiterLogin,
    },
    {
      id: 'preparation' as const,
      title: 'Preparation Staff',
      titleAr: 'محضر الطلبات',
      description: 'Prepare and track orders in real-time',
      descAr: 'تحضير وتتبع الطلبات مباشرة',
      icon: ChefHat,
      color: 'from-emerald-500 to-teal-600',
      hoverColor: 'hover:shadow-emerald-500/25',
      onClick: () => setRole('preparation'),
    },
    {
      id: 'manager' as const,
      title: 'Manager',
      titleAr: 'المدير',
      description: 'Monitor statistics and manage operations',
      descAr: 'مراقبة الإحصائيات وإدارة العمليات',
      icon: BarChart3,
      color: 'from-blue-500 to-cyan-600',
      hoverColor: 'hover:shadow-blue-500/25',
      onClick: () => setRole('manager'),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-amber-200/30 dark:bg-amber-900/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-200/30 dark:bg-emerald-900/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-200/20 dark:bg-blue-900/10 rounded-full blur-3xl" />
      </div>

      {/* Dark mode toggle */}
      <button
        onClick={toggleDarkMode}
        className="absolute top-6 right-6 p-3 rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 border border-slate-200 dark:border-slate-700"
      >
        {darkMode ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slate-600" />}
      </button>

      <div className="relative z-10 text-center mb-12">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-xl shadow-amber-500/25 mb-6">
          <Coffee className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-2">
          CaféFlow
        </h1>
        <p className="text-lg text-slate-500 dark:text-slate-400">
          Real-Time Cafe Management System
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
        {roles.map((r) => (
          <button
            key={r.id}
            onClick={r.onClick}
            className={`group relative bg-white dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg ${r.hoverColor} hover:shadow-2xl transition-all duration-500 border border-slate-200 dark:border-slate-700 hover:border-transparent hover:-translate-y-1`}
          >
            <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${r.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
              <r.icon className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{r.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-2 font-medium" dir="rtl">{r.titleAr}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{r.description}</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1" dir="rtl">{r.descAr}</p>
          </button>
        ))}
      </div>

      <p className="relative z-10 mt-12 text-sm text-slate-400 dark:text-slate-600">
        Select your role to get started
      </p>
    </div>
  );
}
