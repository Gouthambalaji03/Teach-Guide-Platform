import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  LogIn,
  UserPlus,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Zap
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [centreId, setCentreId] = useState('Central Office');
  const [role, setRole] = useState<'volunteer' | 'admin'>('volunteer');
  const [adminCode, setAdminCode] = useState('TEACH_ADMIN_2026');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({
          name,
          email,
          password,
          centreId,
          requestedRole: role,
          adminCode: role === 'admin' ? adminCode : undefined
        });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Instant Demo Login
  const handleQuickLogin = async (targetRole: 'admin' | 'volunteer') => {
    setError(null);
    setLoading(true);
    try {
      if (targetRole === 'admin') {
        await login({ email: 'admin@teachguide.org', password: 'AdminPassword123!' });
      } else {
        await login({ email: 'volunteer@teachguide.org', password: 'VolunteerPassword123!' });
      }
    } catch (err: any) {
      setError(err.message || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Form Field Auto-Fill
  const handleDemoFill = (targetRole: 'admin' | 'volunteer') => {
    setError(null);
    if (mode === 'login') {
      if (targetRole === 'admin') {
        setEmail('admin@teachguide.org');
        setPassword('AdminPassword123!');
      } else {
        setEmail('volunteer@teachguide.org');
        setPassword('VolunteerPassword123!');
      }
    } else {
      // In register mode, fill fresh non-conflicting credentials
      if (targetRole === 'admin') {
        setRole('admin');
        setName('Admin Lead');
        setEmail(`admin_${Math.floor(100 + Math.random() * 900)}@teachguide.org`);
        setPassword('AdminPassword123!');
        setAdminCode('TEACH_ADMIN_2026');
        setCentreId('Central Office');
      } else {
        setRole('volunteer');
        setName('Volunteer Teacher');
        setEmail(`volunteer_${Math.floor(100 + Math.random() * 900)}@teachguide.org`);
        setPassword('VolunteerPassword123!');
        setCentreId('South Centre');
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient gradient */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-500/20 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-indigo-500/10 blur-[100px] pointer-events-none rounded-full" />

      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden relative z-10">
        {/* Header */}
        <div className="p-5 sm:p-8 pb-5 sm:pb-6 text-center border-b border-slate-100 bg-slate-50/50">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white mx-auto shadow-lg shadow-brand-500/30 mb-3 sm:mb-4">
            <BookOpen className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">Teach Guide Platform</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Grade 10 Mathematics Teaching Workspace</p>

          <div className="flex bg-slate-200/80 p-1 rounded-xl mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* 1-Click Instant Login Banner */}
        <div className="px-5 sm:px-8 pt-4 pb-0">
          <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
              <Zap className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600" />
              1-Click Demo Login:
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin')}
                disabled={loading}
                className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 shadow-2xs transition-all disabled:opacity-50"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('volunteer')}
                disabled={loading}
                className="px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-brand-600 hover:text-white hover:border-brand-600 shadow-2xs transition-all disabled:opacity-50"
              >
                Volunteer
              </button>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-8 pt-4 space-y-4">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="volunteer@teachguide.org"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Account Role
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('volunteer')}
                    className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                      role === 'volunteer'
                        ? 'bg-brand-50 border-brand-500 text-brand-700 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 text-brand-600" />
                    Volunteer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                      role === 'admin'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    Administrator
                  </button>
                </div>
              </div>

              {role === 'admin' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Admin Access Key
                    </label>
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 font-semibold px-2 py-0.5 rounded-md border border-indigo-200">
                      Key: TEACH_ADMIN_2026
                    </span>
                  </div>
                  <input
                    type="password"
                    required
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    placeholder="TEACH_ADMIN_2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/20 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Teaching Centre
                </label>
                <select
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-white"
                >
                  <option value="Central Office">Central Office / Admin</option>
                  <option value="North Centre">North Learning Centre</option>
                  <option value="South Centre">South Learning Centre</option>
                  <option value="East Centre">East Learning Centre</option>
                  <option value="West Centre">West Learning Centre</option>
                </select>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full mt-2 py-3 px-4 text-white font-semibold rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
              mode === 'register' && role === 'admin'
                ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/25'
                : 'bg-brand-600 hover:bg-brand-700 shadow-brand-500/25'
            }`}
          >
            {loading ? (
              <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
            ) : mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4" /> Sign In
              </>
            ) : role === 'admin' ? (
              <>
                <ShieldCheck className="w-4 h-4" /> Create Administrator Account
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Create Volunteer Account
              </>
            )}
          </button>
        </form>

        {/* Form Quick Fill */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Auto-fill form fields:
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('admin')}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-md font-medium text-slate-700 hover:border-brand-500 hover:text-brand-600 transition-all"
            >
              Fill Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('volunteer')}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-md font-medium text-slate-700 hover:border-brand-500 hover:text-brand-600 transition-all"
            >
              Fill Volunteer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
