import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type Database = {
  public: {
    Tables: {
      sessions: {
        Row: {
          id: string;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          code?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          created_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          session_id: string;
          name: string;
          name_ar: string | null;
          icon: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          name: string;
          name_ar?: string | null;
          icon?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          name?: string;
          name_ar?: string | null;
          icon?: string | null;
          sort_order?: number;
          created_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          name: string;
          name_ar: string | null;
          price: number;
          image_url: string | null;
          is_available: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          name: string;
          name_ar?: string | null;
          price?: number;
          image_url?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string;
          name?: string;
          name_ar?: string | null;
          price?: number;
          image_url?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          session_id: string;
          order_number: number;
          table_number: number;
          status: 'preparing' | 'ready' | 'delivered' | 'cancelled';
          total: number;
          created_at: string;
          prepared_at: string | null;
          delivered_at: string | null;
          cancelled_at: string | null;
        };
        Insert: {
          id?: string;
          session_id: string;
          order_number: number;
          table_number: number;
          status?: 'preparing' | 'ready' | 'delivered' | 'cancelled';
          total?: number;
          created_at?: string;
          prepared_at?: string | null;
          delivered_at?: string | null;
          cancelled_at?: string | null;
        };
        Update: {
          id?: string;
          session_id?: string;
          order_number?: number;
          table_number?: number;
          status?: 'preparing' | 'ready' | 'delivered' | 'cancelled';
          total?: number;
          created_at?: string;
          prepared_at?: string | null;
          delivered_at?: string | null;
          cancelled_at?: string | null;
        };
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name: string;
          price: number;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          price: number;
          quantity?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          price?: number;
          quantity?: number;
          created_at?: string;
        };
      };
    };
  };
};

export type Session = Database['public']['Tables']['sessions']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type Order = Database['public']['Tables']['orders']['Row'];
export type OrderItem = Database['public']['Tables']['order_items']['Row'];

export type OrderWithItems = Order & { order_items: OrderItem[] };
