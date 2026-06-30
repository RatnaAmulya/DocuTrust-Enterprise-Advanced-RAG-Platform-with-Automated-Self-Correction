import React from 'react';
import { FileText, MessageSquare, Database, BarChart2 } from 'lucide-react';
import { GlassCard } from './GlassCard';

interface DashboardMetricsProps {
  stats: {
    total_documents: number;
    total_questions: number;
    storage_usage_bytes: number;
    most_queried_documents?: Array<{ filename: string; query_count: number }>;
  };
}

export const DashboardMetrics: React.FC<DashboardMetricsProps> = ({ stats }) => {
  const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const cards = [
    {
      title: 'Total Documents',
      value: stats.total_documents,
      subtitle: 'Uploaded PDFs, DOCX, TXT',
      icon: FileText,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
      gradient: 'from-blue-500/5 to-cyan-500/5'
    },
    {
      title: 'Questions Asked',
      value: stats.total_questions,
      subtitle: 'Natural language queries',
      icon: MessageSquare,
      color: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
      gradient: 'from-violet-500/5 to-indigo-500/5'
    },
    {
      title: 'Vector Storage',
      value: formatBytes(stats.storage_usage_bytes),
      subtitle: 'Local document DB scale',
      icon: Database,
      color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      gradient: 'from-cyan-500/5 to-blue-500/5'
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {cards.map((card, idx) => (
        <GlassCard 
          key={idx} 
          className={`relative overflow-hidden bg-gradient-to-tr ${card.gradient}`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-[13px] text-gray-500 font-semibold uppercase tracking-wider">
                {card.title}
              </span>
              <div className="text-3xl font-extrabold text-white tracking-tight">
                {card.value}
              </div>
              <p className="text-xs text-gray-400 font-medium">
                {card.subtitle}
              </p>
            </div>
            
            <div className={`p-3 rounded-xl border ${card.color} shrink-0 shadow-inner`}>
              <card.icon size={22} />
            </div>
          </div>
          
          {/* Subtle bottom decorative glow lines */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
        </GlassCard>
      ))}
    </div>
  );
};
