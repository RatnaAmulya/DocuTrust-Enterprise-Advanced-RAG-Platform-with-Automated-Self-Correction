import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`glass-panel rounded-2xl p-6 transition-all duration-300 ${onClick ? 'cursor-pointer hover:border-blue-500/25 hover:shadow-lg hover:shadow-blue-500/5 hover:-translate-y-0.5' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
