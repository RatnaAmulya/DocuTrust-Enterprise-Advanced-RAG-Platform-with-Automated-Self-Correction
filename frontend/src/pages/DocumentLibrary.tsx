import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Trash2, 
  Search, 
  Eye, 
  UploadCloud, 
  Loader,
  AlertCircle,
  Database,
  Calendar,
  FileSpreadsheet
} from 'lucide-react';
import api from '../services/api';
import { GlassCard } from '../components/GlassCard';

interface Document {
  id: string;
  filename: string;
  file_type: string;
  size_bytes: number;
  chunk_count: number;
  summary: string | null;
  created_at: string;
}

export const DocumentLibrary: React.FC = () => {
  const navigate = useNavigate();
  
  const [documents, setDocuments] = useState<Document[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Summary view modal state
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/api/documents/list');
      setDocuments(res.data);
    } catch (err) {
      setErrorMsg('Failed to load document library. Verify database connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete and de-index "${name}"? This will rebuild the vector index.`)) return;

    try {
      await api.delete(`/api/documents/${id}`);
      setDocuments(prev => prev.filter(d => d.id !== id));
      if (selectedDoc?.id === id) {
        setSelectedDoc(null);
      }
    } catch (err) {
      alert("Failed to delete document.");
    }
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.filename.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader size={30} className="text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Knowledge Base Library</h1>
          <p className="text-xs text-gray-500">Manage uploaded source files and examine AI summaries</p>
        </div>
        <button
          onClick={() => navigate('/upload')}
          className="glass-btn-primary py-2.5 px-5 text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <UploadCloud size={14} /> Index Document
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-2xl flex items-center gap-3 text-xs text-red-400">
          <AlertCircle size={18} /> {errorMsg}
        </div>
      )}

      {/* Filter and stats banner */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-4 top-3.5 text-gray-500" />
          <input 
            type="text" 
            placeholder="Search documents by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="glass-input pl-11 py-2.5 text-xs w-full"
          />
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-500 font-semibold uppercase tracking-wider">
          <span className="flex items-center gap-1.5"><Database size={13} /> {documents.length} Files</span>
          <span className="h-3 w-px bg-white/10"></span>
          <span className="flex items-center gap-1.5">
            <FileSpreadsheet size={13} /> {documents.reduce((acc, curr) => acc + curr.chunk_count, 0)} Chunks
          </span>
        </div>
      </div>

      {/* Document table/cards */}
      {filteredDocs.length === 0 ? (
        <GlassCard className="text-center py-16 flex flex-col items-center justify-center">
          <FileText size={40} className="text-gray-600 mb-4 animate-pulse" />
          <h3 className="text-sm font-bold text-gray-400 mb-1.5">No Documents Found</h3>
          <p className="text-xs text-gray-500 max-w-sm mb-6">
            {searchTerm ? "No files matches your search query." : "You haven't uploaded any documents to this workspace database namespace yet."}
          </p>
          {!searchTerm && (
            <button 
              onClick={() => navigate('/upload')}
              className="glass-btn-secondary py-2 px-5 text-xs font-semibold"
            >
              Upload First File
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => (
            <GlassCard 
              key={doc.id}
              className="flex flex-col justify-between border-white/5 hover:border-blue-500/10 transition-all group"
            >
              <div>
                {/* Top file meta */}
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                      <FileText size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate max-w-[200px] group-hover:text-blue-400 transition-colors">
                        {doc.filename}
                      </h3>
                      <span className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">
                        {doc.file_type} File
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex gap-1.5">
                    <button 
                      onClick={() => setSelectedDoc(doc)}
                      className="p-2 rounded-lg bg-white/3 hover:bg-white/7 border border-white/5 text-gray-400 hover:text-white transition-colors cursor-pointer"
                      title="View AI Summary"
                    >
                      <Eye size={13} />
                    </button>
                    <button 
                      onClick={() => handleDelete(doc.id, doc.filename)}
                      className="p-2 rounded-lg bg-red-500/5 hover:bg-red-500/15 border border-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      title="De-index Document"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                
                {/* Secondary meta grid */}
                <div className="grid grid-cols-3 gap-3 border-y border-white/5 py-3 my-3 text-[11px] font-semibold text-gray-400">
                  <div className="space-y-0.5">
                    <span className="text-gray-600 block text-[9px] uppercase tracking-wider">File Size</span>
                    <span>{formatBytes(doc.size_bytes)}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-gray-600 block text-[9px] uppercase tracking-wider">Chunks</span>
                    <span>{doc.chunk_count} partitions</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-gray-600 block text-[9px] uppercase tracking-wider">Indexed</span>
                    <span className="flex items-center gap-1"><Calendar size={10} /> {doc.created_at.split('T')[0]}</span>
                  </div>
                </div>
              </div>

              {/* Brief preview or status */}
              <p className="text-xs text-gray-400 line-clamp-2 italic leading-relaxed pt-1">
                {doc.summary || "Summary generation in progress..."}
              </p>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Summary View Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 bg-[#11131e] border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-blue-400" />
                <h3 className="text-sm font-bold text-white truncate max-w-xs">{selectedDoc.filename}</h3>
                <span className="text-xs text-gray-500">AI Summary Profile</span>
              </div>
              <button 
                onClick={() => setSelectedDoc(null)}
                className="text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-2 select-text">
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-wider block">Document Synopsis:</span>
                <p className="text-sm text-gray-200 leading-relaxed font-sans">
                  {selectedDoc.summary || "This document does not have an AI summary generated yet. Verify your Gemini configuration settings."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs border-t border-white/5 pt-4">
                <div className="space-y-1">
                  <span className="text-gray-500 uppercase tracking-wider text-[9px] block">Storage Node Path</span>
                  <span className="font-mono text-[10px] text-gray-400 truncate block">storage/uploads/{selectedDoc.filename}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-gray-500 uppercase tracking-wider text-[9px] block">Indexing Dimension</span>
                  <span className="text-gray-400 block">384 vector features (HuggingFace)</span>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 bg-[#11131e] border-t border-white/5 flex justify-end gap-3">
              <button 
                onClick={() => setSelectedDoc(null)}
                className="glass-btn-secondary py-2 px-5 text-xs"
              >
                Done
              </button>
              <button 
                onClick={() => {
                  setSelectedDoc(null);
                  navigate('/chat');
                }}
                className="glass-btn-primary py-2 px-5 text-xs flex items-center gap-1.5"
              >
                Query Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
