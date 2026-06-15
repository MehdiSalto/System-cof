import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabase';
import { ArrowRight, ChefHat, AlertCircle } from 'lucide-react';

export default function PreparationLogin() {
  const { setRole, setSessionId, setSessionCode } = useApp();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    if (!code.trim()) {
      setError('Please enter a session code');
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('sessions')
      .select('*')
      .eq('code', code.trim().toUpperCase())
      .single();

    if (fetchError || !data) {
      setError('Invalid session code. Please try again.');
      setLoading(false);
      return;
    }

    setSessionId(data.id);
    setSessionCode(data.code);
    setRole('preparation');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/25 mb-4">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Join Kitchen</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1" dir="rtl">أدخل رمز الجلسة للانضمام</p>
        </div>

        <div className="bg-white dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-slate-200 dark:border-slate-700">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Session Code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            placeholder="Enter session code (e.g., ABC123)"
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-center text-xl font-mono tracking-widest"
            maxLength={6}
            autoFocus
          />

          {error && (
            <div className="flex items-center gap-2 mt-3 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={loading}
            className="w-full mt-6 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Connect <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        <button
          onClick={() => setRole(null)}
          className="w-full mt-4 text-center text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        >
          Back to role selection
        </button>
      </div>
    </div>
  );
}
