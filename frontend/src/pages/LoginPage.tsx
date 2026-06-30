import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Loader, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/GlassCard';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const isExpired = searchParams.get('expired') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0b10] flex flex-col justify-center items-center px-6 relative overflow-hidden">
      {/* Glow blobs */}
      <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[20%] right-[20%] w-[40%] h-[40%] bg-violet-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Logo */}
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="flex items-center gap-3 mb-3 cursor-pointer">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/20">
              <ShieldCheck size={22} />
            </div>
            <span className="font-bold text-xl text-white tracking-tight">DocuTrust</span>
          </Link>
          <h2 className="text-xl font-bold text-gray-200">Sign in to your account</h2>
          <p className="text-xs text-gray-500 mt-1">Enter your credentials below to access the platform</p>
        </div>

        {isExpired && (
          <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl flex items-center gap-2.5 text-xs text-amber-400">
            <AlertCircle size={15} /> Your authentication session has expired. Please sign in again.
          </div>
        )}

        <GlassCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl flex items-center gap-2.5 text-xs text-red-400">
                <AlertCircle size={15} /> {errorMsg}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-3.5 text-gray-500" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@enterprise.com" 
                  required
                  className="glass-input pl-11 w-full text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">Password</label>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-3.5 text-gray-500" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" 
                  required
                  className="glass-input pl-11 w-full text-sm"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="glass-btn-primary w-full py-3 mt-2 text-sm flex items-center justify-center gap-2"
            >
              {loading ? <Loader size={16} className="animate-spin text-white" /> : 'Sign In'}
            </button>
          </form>
        </GlassCard>

        <p className="text-center text-xs text-gray-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-semibold underline decoration-blue-500/30">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
};
