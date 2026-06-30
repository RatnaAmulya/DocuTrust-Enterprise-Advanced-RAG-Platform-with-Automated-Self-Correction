import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Zap, FileSearch, Sparkles, Database } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#0a0b10] flex flex-col justify-between overflow-hidden relative">
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-violet-500/10 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/20">
            <ShieldCheck size={22} />
          </div>
          <span className="font-bold text-lg text-white tracking-tight">DocuTrust</span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="text-gray-400 hover:text-white px-4 py-2.5 text-[14.5px] font-medium transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="glass-btn-primary py-2 px-5 text-sm">
            Register
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto w-full px-6 py-16 flex-1 flex flex-col items-center justify-center text-center z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400 mb-6 animate-pulse">
          <Sparkles size={12} /> Enterprise-Grade Cognitive Search
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-6 max-w-3xl leading-[1.15]">
          Advanced RAG Platform with{' '}
          <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
            Self-Correction
          </span>
        </h1>
        
        <p className="text-gray-400 text-lg md:text-xl max-w-2xl mb-10 leading-relaxed font-light">
          Upload PDFs, DOCX, and TXT files. Interact with your knowledge base using vector hybrid search. Grade retrieval quality automatically, rewrite queries, and stream cited answers with absolute trust.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-20">
          <Link 
            to={isAuthenticated ? "/dashboard" : "/register"}
            className="glass-btn-primary py-3.5 px-8 text-base flex items-center justify-center gap-2"
          >
            Launch Platform <ArrowRight size={18} />
          </Link>
          <a 
            href="#features"
            className="glass-btn-secondary py-3.5 px-8 text-base flex items-center justify-center"
          >
            Explore Capabilities
          </a>
        </div>

        {/* Feature Highlights Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-10">
          <div className="glass-panel p-6 rounded-2xl text-left border border-white/5 bg-white/2">
            <div className="h-10 w-10 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/10 flex items-center justify-center mb-4">
              <Zap size={20} />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Self-Corrective Pipeline</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              If initial retrieval scores fail evaluation, the engine triggers Gemini query optimization, expanding synonyms and running a second vector query to fetch richer context.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl text-left border border-white/5 bg-white/2">
            <div className="h-10 w-10 rounded-lg bg-violet-500/15 text-violet-400 border border-violet-500/10 flex items-center justify-center mb-4">
              <FileSearch size={20} />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Keyword + Semantic Search</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Combines dense vector retrieval (FAISS + Hugging Face) with sparse keyword matching to build a hybrid ranking model that ensures terms-of-art and semantic details are found.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl text-left border border-white/5 bg-white/2">
            <div className="h-10 w-10 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/10 flex items-center justify-center mb-4">
              <Database size={20} />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Dual-Mode Persistence</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Designed with MongoDB Atlas compatibility. Includes a zero-configuration SQLite fallback system that allows testing out-of-the-box in milliseconds.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-xs text-gray-500 z-10 bg-[#07080c]/50">
        <p>&copy; 2026 DocuTrust AI. Built with React, TypeScript, FastAPI, FAISS, and Gemini.</p>
      </footer>
    </div>
  );
};
