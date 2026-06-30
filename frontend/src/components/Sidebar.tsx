import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UploadCloud, 
  MessageSquare, 
  Library, 
  Settings, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload Documents', path: '/upload', icon: UploadCloud },
    { name: 'AI Chat', path: '/chat', icon: MessageSquare },
    { name: 'Document Library', path: '/library', icon: Library },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside 
      className={`glass-panel border-y-0 border-l-0 h-full flex flex-col justify-between transition-all duration-300 relative ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Top Brand Area */}
      <div>
        <div className="p-6 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/25">
              <ShieldCheck size={22} />
            </div>
            {!isCollapsed && (
              <span className="font-bold text-lg bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent tracking-tight whitespace-nowrap">
                DocuTrust
              </span>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5 flex-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-inner'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
                }`
              }
            >
              <item.icon size={20} className="shrink-0" />
              {!isCollapsed && <span className="text-[14.5px]">{item.name}</span>}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Profile and Action Area */}
      <div className="p-4 border-t border-white/5 space-y-4">
        {user && !isCollapsed && (
          <div className="flex items-center gap-3 p-2 bg-white/3 rounded-xl border border-white/5">
            <div className="h-9 w-9 rounded-lg bg-violet-600/20 text-violet-400 flex items-center justify-center font-bold text-sm shrink-0 border border-violet-500/10">
              {user.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-200 truncate">{user.full_name}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-medium text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200 cursor-pointer border border-transparent"
        >
          <LogOut size={20} className="shrink-0" />
          {!isCollapsed && <span className="text-[14.5px]">Sign Out</span>}
        </button>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-20 bg-[#11131e] border border-white/10 text-gray-400 hover:text-white rounded-full p-1.5 cursor-pointer shadow-lg hidden md:block"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </aside>
  );
};
