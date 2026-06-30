import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Info } from 'lucide-react';
import { UploadArea } from '../components/UploadArea';
import { GlassCard } from '../components/GlassCard';

export const DocumentUpload: React.FC = () => {
  const navigate = useNavigate();

  const handleUploadSuccess = () => {
    // Optionally redirect to Library or AIChat
    setTimeout(() => {
      navigate('/library');
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Index New Document</h1>
        <p className="text-xs text-gray-500">Inject structured files directly into your isolated FAISS semantic vector directory</p>
      </div>

      <GlassCard className="flex flex-col items-center justify-center py-10">
        <UploadArea onUploadSuccess={handleUploadSuccess} />
      </GlassCard>

      {/* Info panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard className="flex gap-4">
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1.5">Secure Document Chunks</h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Files are split semantically using paragraph and sentence markers. Vector indices are stored locally and isolates user directories preventing data leakage.
            </p>
          </div>
        </GlassCard>

        <GlassCard className="flex gap-4">
          <div className="h-9 w-9 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
            <Info size={18} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1.5">Embedding Model Details</h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Generated locally using the <strong>sentence-transformers/all-MiniLM-L6-v2</strong> model (384 vector dimensions). Generates highly concise semantic maps.
            </p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
