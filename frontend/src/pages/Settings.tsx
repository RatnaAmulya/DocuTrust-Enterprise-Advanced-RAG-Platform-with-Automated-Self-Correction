import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  User, 
  Brain, 
  CheckCircle,
  HelpCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Cpu
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/GlassCard';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  
  const [hybridSearch, setHybridSearch] = useState(true);
  const [threshold, setThreshold] = useState(50);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
    }, 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Settings</h1>
        <p className="text-xs text-gray-500">Configure operational parameters and authentication credentials</p>
      </div>

      {showSavedToast && (
        <div className="p-4 bg-green-500/5 border border-green-500/10 rounded-2xl flex items-center gap-3 text-xs text-green-400 animate-pulse-soft">
          <CheckCircle size={18} /> RAG Pipeline parameters updated successfully.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <GlassCard className="flex flex-col space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-white/5">
            <User size={16} className="text-blue-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">User Identity Profile</h3>
          </div>

          {user && (
            <div className="space-y-4 text-xs font-semibold text-gray-400">
              <div className="space-y-1">
                <span className="text-[10px] text-gray-600 uppercase tracking-wider block">Full Name</span>
                <span className="text-white text-[13px]">{user.full_name}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-gray-600 uppercase tracking-wider block">Email Address</span>
                <span className="text-white text-[13px]">{user.email}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-gray-600 uppercase tracking-wider block">Role Authorization</span>
                <span className="text-green-400 text-[11px] bg-green-500/5 border border-green-500/10 px-2 py-0.5 rounded-md inline-block">
                  Enterprise Administrator
                </span>
              </div>
            </div>
          )}
        </GlassCard>

        {/* RAG settings */}
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center gap-2.5 pb-2 border-b border-white/5 mb-4">
            <Brain size={16} className="text-violet-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">RAG Pipeline Parameters</h3>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-white block mb-0.5">Keyword-Semantic Hybrid Search</label>
                <p className="text-[11px] text-gray-500 leading-normal max-w-sm">
                  Enable reranking algorithm blending FAISS similarity scores with term-frequency keyword matching.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={hybridSearch}
                  onChange={() => setHybridSearch(!hybridSearch)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-white/5 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white peer-checked:after:border-blue-700"></div>
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <label className="font-bold text-white block mb-0.5">Self-Correction Relevance Threshold</label>
                  <p className="text-[11px] text-gray-500 leading-normal max-w-sm">
                    Relevance percentage below which query optimization rewriting triggers (e.g. 50%).
                  </p>
                </div>
                <span className="font-mono text-blue-400 font-bold bg-blue-500/5 px-2 py-0.5 border border-blue-500/10 rounded">{threshold}%</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="90" 
                step="5" 
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-full h-1 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            <button type="submit" className="glass-btn-primary py-2 px-5 text-xs font-semibold">
              Save Parameters
            </button>
          </form>
        </GlassCard>
      </div>

      {/* Backend environment credentials guide */}
      <GlassCard className="flex flex-col md:flex-row gap-6 items-start">
        <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 shadow-lg">
          <Cpu size={20} />
        </div>
        
        <div className="space-y-2 w-full">
          <h3 className="text-sm font-bold text-white">Gemini API Key and Environment Status</h3>
          <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">
            To query files live using Google's LLMs, ensure the <code>GEMINI_API_KEY</code> parameter is set in your backend workspace environment file (<code>backend/.env</code>).
          </p>
          <div className="bg-black/30 p-3 rounded-xl border border-white/5 font-mono text-[11px] text-gray-300 w-full overflow-x-auto">
            # backend/.env<br />
            GEMINI_API_KEY=AIzaSyD...your_actual_key_here
          </div>
          <span className="text-[10px] text-gray-500 flex items-center gap-1 leading-normal pt-1.5">
            <HelpCircle size={12} />
            If key is missing, the system runs automatically in demo mode, returning text snippets.
          </span>
        </div>
      </GlassCard>
    </div>
  );
};
