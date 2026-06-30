import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import api from '../services/api';

interface UploadAreaProps {
  onUploadSuccess?: (doc: any) => void;
}

export const UploadArea: React.FC<UploadAreaProps> = ({ onUploadSuccess }) => {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx' && ext !== 'doc' && ext !== 'txt' && ext !== 'md') {
      setStatus('error');
      setErrorMsg('Invalid file type. Only PDF, DOCX, and TXT are supported.');
      setFile(null);
      return;
    }
    setFile(selectedFile);
    setStatus('idle');
    setErrorMsg('');
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleUpload = async () => {
    if (!file) return;

    setStatus('uploading');
    setStatusMsg('Sending file to server...');
    setProgress(15);
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      // Simulate visual upload stages for premium UX
      const timer1 = setTimeout(() => {
        setProgress(40);
        setStatus('processing');
        setStatusMsg('Extracting text content...');
      }, 800);

      const timer2 = setTimeout(() => {
        setProgress(70);
        setStatusMsg('Running semantic chunking & local vector embeddings...');
      }, 2000);

      const timer3 = setTimeout(() => {
        setProgress(90);
        setStatusMsg('Synthesizing document summary with Gemini...');
      }, 3500);

      const res = await api.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      
      setProgress(100);
      setStatus('success');
      setStatusMsg('Document processed and indexed successfully!');
      setFile(null);
      
      if (onUploadSuccess) {
        onUploadSuccess(res.data);
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.response?.data?.detail || 'Failed to upload and process document.');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition-all duration-300 min-h-[300px] bg-[#11131e]/40 backdrop-blur-md ${
          dragActive 
            ? 'border-blue-500 bg-blue-500/5 scale-[1.01]' 
            : file 
              ? 'border-violet-500/50 bg-violet-500/2'
              : 'border-white/10 hover:border-white/20'
        }`}
      >
        <input 
          ref={fileInputRef}
          type="file" 
          className="hidden" 
          accept=".pdf,.docx,.doc,.txt,.md"
          onChange={handleChange}
        />

        {/* Upload States UI */}
        {status === 'idle' && !file && (
          <div className="text-center flex flex-col items-center">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-500/10 to-violet-500/10 border border-white/5 flex items-center justify-center text-blue-400 mb-5 shadow-lg shadow-blue-500/5 group-hover:scale-110 transition-transform duration-300">
              <UploadCloud size={32} />
            </div>
            <h3 className="text-lg font-semibold text-gray-200 mb-1.5">Upload document</h3>
            <p className="text-sm text-gray-400 mb-6 max-w-sm">
              Drag and drop your PDF, DOCX, or TXT file here, or click to browse files
            </p>
            <button 
              onClick={onButtonClick}
              className="glass-btn-secondary py-2.5 px-6 text-sm"
            >
              Browse Files
            </button>
            <p className="text-[11px] text-gray-500 mt-4">
              Maximum upload size: 15MB
            </p>
          </div>
        )}

        {/* File Selected State */}
        {status === 'idle' && file && (
          <div className="text-center w-full max-w-md flex flex-col items-center">
            <div className="h-14 w-14 rounded-xl bg-violet-500/15 border border-violet-500/20 text-violet-400 flex items-center justify-center mb-4">
              <FileText size={28} />
            </div>
            <h4 className="text-[15px] font-semibold text-gray-200 mb-1 truncate max-w-xs">{file.name}</h4>
            <p className="text-xs text-gray-400 mb-6">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
            
            <div className="flex gap-3 w-full">
              <button 
                onClick={() => setFile(null)}
                className="glass-btn-secondary flex-1 py-2.5 text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleUpload}
                className="glass-btn-primary flex-1 py-2.5 text-sm"
              >
                Process File
              </button>
            </div>
          </div>
        )}

        {/* Uploading/Processing State */}
        {(status === 'uploading' || status === 'processing') && (
          <div className="text-center w-full max-w-sm flex flex-col items-center">
            <div className="relative flex items-center justify-center mb-6">
              <Loader size={36} className="text-blue-400 animate-spin" />
            </div>
            <h4 className="text-sm font-semibold text-gray-200 mb-2">{statusMsg}</h4>
            
            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-2">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-500 rounded-full"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <span className="text-xs text-gray-500">{progress}% completed</span>
          </div>
        )}

        {/* Success State */}
        {status === 'success' && (
          <div className="text-center flex flex-col items-center">
            <div className="h-14 w-14 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 flex items-center justify-center mb-4">
              <CheckCircle size={28} />
            </div>
            <h4 className="text-md font-semibold text-gray-200 mb-1">{statusMsg}</h4>
            <p className="text-xs text-gray-400 mb-6">The document chunks have been registered in the vector index.</p>
            <button 
              onClick={() => setStatus('idle')}
              className="glass-btn-secondary py-2 px-5 text-xs"
            >
              Upload Another File
            </button>
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="text-center flex flex-col items-center max-w-md">
            <div className="h-14 w-14 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4">
              <AlertCircle size={28} />
            </div>
            <h4 className="text-md font-semibold text-gray-200 mb-2">Upload Failed</h4>
            <p className="text-sm text-red-400/80 mb-6 bg-red-500/5 border border-red-500/10 px-4 py-2.5 rounded-xl">{errorMsg}</p>
            <button 
              onClick={() => setStatus('idle')}
              className="glass-btn-secondary py-2 px-5 text-xs"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
