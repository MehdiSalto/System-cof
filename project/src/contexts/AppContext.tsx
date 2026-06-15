import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, Category, Product } from '../lib/supabase';

type UserRole = 'waiter' | 'preparation' | 'manager' | null;

interface AppState {
  role: UserRole;
  sessionId: string | null;
  sessionCode: string | null;
  categories: Category[];
  products: Product[];
  darkMode: boolean;
  setRole: (role: UserRole) => void;
  setSessionId: (id: string | null) => void;
  setSessionCode: (code: string | null) => void;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionCode, setSessionCode] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cafe-dark-mode');
      if (saved !== null) return saved === 'true';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('cafe-dark-mode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    if (!sessionId) return;

    const fetchData = async () => {
      const [catRes, prodRes] = await Promise.all([
        supabase.from('categories').select('*').eq('session_id', sessionId).order('sort_order'),
        supabase.from('products').select('*, categories!inner(session_id)').eq('categories.session_id', sessionId).eq('is_available', true),
      ]);

      if (catRes.data) setCategories(catRes.data as Category[]);
      if (prodRes.data) setProducts(prodRes.data as Product[]);
    };

    fetchData();

    const catChannel = supabase
      .channel(`categories-${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories', filter: `session_id=eq.${sessionId}` }, fetchData)
      .subscribe();

    const prodChannel = supabase
      .channel(`products-${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, fetchData)
      .subscribe();

    return () => {
      supabase.removeChannel(catChannel);
      supabase.removeChannel(prodChannel);
    };
  }, [sessionId]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <AppContext.Provider
      value={{
        role, sessionId, sessionCode, categories, products, darkMode,
        setRole, setSessionId, setSessionCode, toggleDarkMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
