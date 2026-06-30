import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  MessageSquare, 
  Database, 
  Clock, 
  TrendingUp, 
  ArrowRight,
  ShieldCheck,
  Activity,
  AlertCircle
} from 'lucide-react';
import api from '../services/api';
import { DashboardMetrics } from '../components/DashboardMetrics';
import { GlassCard } from '../components/GlassCard';

interface ActivityLog {
  id: string;
  activity_type: string;
  details: string;
  created_at: string;
}

interface StatsData {
  total_documents: number;
  total_questions: number;
  storage_usage_bytes: number;
  most_queried_documents: Array<{ filename: string; query_count: number }>;
  recent_activity: ActivityLog[];
}

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/api/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      setErrorMsg('Failed to load dashboard metrics. Verify database connections.');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'doc_upload':
        return <FileText className="text-blue-400" size={15} />;
      case 'chat_query':
        return <MessageSquare className="text-violet-400" size={15} />;
      default:
        return <Activity className="text-cyan-400" size={15} />;
    }
  };

  const formatActivityTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + d.toLocaleDateString();
    } catch {
      return isoString;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse-soft">
        <div className="h-8 w-48 bg-white/5 rounded-lg mb-4"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-white/5 rounded-2xl"></div>
          <div className="h-32 bg-white/5 rounded-2xl"></div>
          <div className="h-32 bg-white/5 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-white/5 rounded-2xl"></div>
          <div className="h-80 bg-white/5 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (errorMsg || !stats) {
    return (
      <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
        <AlertCircle size={32} className="text-red-400" />
        <h3 className="text-md font-bold text-gray-200">Stats Unavailable</h3>
        <p className="text-xs text-red-400/80 max-w-sm">{errorMsg || 'Database response timed out.'}</p>
        <button onClick={fetchDashboardStats} className="glass-btn-secondary px-4 py-2 text-xs">
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">System Performance Console</h1>
          <p className="text-xs text-gray-500">Live operational overview of your private document library and RAG system</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={() => navigate('/upload')}
            className="glass-btn-secondary py-2 px-4 text-xs font-semibold"
          >
            Upload File
          </button>
          <button 
            onClick={() => navigate('/chat')}
            className="glass-btn-primary py-2 px-4 text-xs font-semibold"
          >
            New Chat Thread
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <DashboardMetrics stats={stats} />

      {/* Split details layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <GlassCard className="lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-5">
              <Clock size={16} className="text-blue-400" />
              <h3 className="text-[14px] font-bold text-white uppercase tracking-wider">Recent Activity Feed</h3>
            </div>
            
            {stats.recent_activity.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No recent activities logged.</p>
            ) : (
              <div className="space-y-3.5">
                {stats.recent_activity.map((act) => (
                  <div key={act.id} className="flex gap-4 p-3 hover:bg-white/2 rounded-xl transition-all duration-150 border border-transparent hover:border-white/5">
                    <div className="h-8 w-8 rounded-lg bg-white/3 flex items-center justify-center shrink-0 border border-white/5">
                      {getActivityIcon(act.activity_type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-gray-300 font-medium">{act.details}</p>
                      <span className="text-[10px] text-gray-500 mt-1 block">{formatActivityTime(act.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {stats.recent_activity.length > 0 && (
            <div className="pt-4 mt-4 border-t border-white/5 flex justify-end">
              <button 
                onClick={() => navigate('/library')}
                className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 cursor-pointer"
              >
                Manage Library <ArrowRight size={13} />
              </button>
            </div>
          )}
        </GlassCard>

        {/* Most Queried / Document Distribution */}
        <GlassCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp size={16} className="text-violet-400" />
              <h3 className="text-[14px] font-bold text-white uppercase tracking-wider">Top Indexed Files</h3>
            </div>

            {stats.most_queried_documents.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">Upload files to populate statistics.</p>
            ) : (
              <div className="space-y-4">
                {stats.most_queried_documents.map((doc, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-300 font-medium truncate max-w-[180px]">{doc.filename}</span>
                      <span className="text-gray-500 font-semibold">{doc.query_count} query points</span>
                    </div>
                    {/* Dummy progress bar indicator */}
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full" 
                        style={{ width: `${Math.min(100, (doc.query_count / 15) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 mt-6 border-t border-white/5 text-[11px] text-gray-500 flex items-center gap-1.5 leading-normal">
            <ShieldCheck size={14} className="text-green-500 shrink-0" />
            <span>Document chunk safety guarantees user-specific namespace isolation inside the vector space index.</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
