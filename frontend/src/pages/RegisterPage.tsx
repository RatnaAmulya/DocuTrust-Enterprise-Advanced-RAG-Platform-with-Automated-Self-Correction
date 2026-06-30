import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, User, Loader, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/GlassCard';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await register(email, password, fullName);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Registration failed. Email might already be taken.');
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
          <h2 className="text-xl font-bold text-gray-200">Create your account</h2>
          <p className="text-xs text-gray-500 mt-1">Get started with our advanced self-correcting RAG tools</p>
        </div>

        <GlassCard>
          {success ? (
            <div className="text-center py-6 flex flex-col items-center space-y-3">
              <CheckCircle size={40} className="text-green-400" />
              <h3 className="text-md font-bold text-gray-200">Registration Successful!</h3>
              <p className="text-xs text-gray-500">Redirecting you to the sign-in page...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl flex items-center gap-2.5 text-xs text-red-400">
                  <AlertCircle size={15} /> {errorMsg}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-4 top-3.5 text-gray-500" />
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe" 
                    required
                    className="glass-input pl-11 w-full text-sm"
                  />
                </div>
              </div>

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
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Password</label>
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

              <div className="space-y-1">
                <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Confirm Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-3.5 text-gray-500" />
                  <input 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                {loading ? <Loader size={16} className="animate-spin text-white" /> : 'Register'}
              </button>
            </form>
          )}
        </GlassCard>

        <p className="text-center text-xs text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 font-semibold underline decoration-blue-500/30">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
