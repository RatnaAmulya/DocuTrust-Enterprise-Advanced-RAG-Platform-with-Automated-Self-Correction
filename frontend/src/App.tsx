import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { Dashboard } from './pages/Dashboard';
import { DocumentUpload } from './pages/DocumentUpload';
import { AIChat } from './pages/AIChat';
import { DocumentLibrary } from './pages/DocumentLibrary';
import { Settings } from './pages/Settings';
import { ShieldCheck } from 'lucide-react';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0a0b10]">
        <div className="h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <span className="text-xs text-gray-500">Initializing secure session...</span>
      </div>
    );
  }
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

const MainLayout: React.FC = () => {
  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0b10] select-none text-gray-200">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Background gradient blobbies */}
        <div className="absolute top-[10%] right-[10%] w-[30%] h-[30%] bg-blue-500/3 rounded-full blur-[80px] pointer-events-none"></div>
        
        {/* Header bar */}
        <header className="h-16 px-8 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#0a0b10]/40 backdrop-blur-md z-10">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider">Enterprise Security Workspace</span>
          </div>
          
          <div className="flex items-center gap-3 text-xs font-semibold text-gray-300 bg-white/3 border border-white/5 px-3 py-1.5 rounded-lg shadow-inner">
            <ShieldCheck size={14} className="text-green-500" />
            <span>RAG Node: Local FAISS Indexer</span>
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
          </div>
        </header>
        
        {/* Scrollable content area */}
        <main className="flex-1 overflow-y-auto p-8 relative z-10">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="upload" element={<DocumentUpload />} />
            <Route path="chat" element={<AIChat />} />
            <Route path="library" element={<DocumentLibrary />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Private Routes */}
          <Route 
            path="/*" 
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
