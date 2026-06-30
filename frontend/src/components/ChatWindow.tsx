import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Download, 
  Brain, 
  Check, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  ExternalLink,
  ShieldAlert,
  Bot,
  User,
  Sparkles,
  Info
} from 'lucide-react';
import { API_BASE_URL } from '../services/api';

interface Citation {
  id: number;
  source: string;
  page: number;
  text: string;
}

interface Step {
  type: 'info' | 'grade' | 'warning' | 'rewrite' | 'error' | 'retrieve_2';
  message: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  confidence?: number;
  query_rewritten?: string | null;
  steps?: Step[];
  created_at?: string;
}

interface ChatWindowProps {
  sessionId: string;
  sessionTitle: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ sessionId, sessionTitle }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Streaming state for active message
  const [streamContent, setStreamContent] = useState('');
  const [streamCitations, setStreamCitations] = useState<Citation[]>([]);
  const [streamConfidence, setStreamConfidence] = useState<number | null>(null);
  const [streamSteps, setStreamSteps] = useState<Step[]>([]);
  const [streamRewritten, setStreamRewritten] = useState<string | null>(null);

  const [expandedDiagnostics, setExpandedDiagnostics] = useState<Record<number, boolean>>({});
  const [activeSourceDetail, setActiveSourceDetail] = useState<Citation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();
    setStreamContent('');
    setStreamCitations([]);
    setStreamConfidence(null);
    setStreamSteps([]);
    setStreamRewritten(null);
    setExpandedDiagnostics({});
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamContent]);

  const fetchMessages = async () => {
    const token = localStorage.getItem('docutrust_token');
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/sessions/${sessionId}/messages`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isGenerating) return;

    const userText = inputText.trim();
    setInputText('');
    
    // Add user message immediately
    const userMsg: Message = { role: 'user', content: userText };
    setMessages(prev => [...prev, userMsg]);
    
    setIsGenerating(true);
    setStreamContent('');
    setStreamCitations([]);
    setStreamConfidence(null);
    setStreamSteps([]);
    setStreamRewritten(null);

    const token = localStorage.getItem('docutrust_token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          session_id: sessionId,
          query: userText
        })
      });

      if (!response.ok) {
        throw new Error("Query execution failed");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // Split by SSE double newline
        const lines = buffer.split('\n\n');
        // Keep the last incomplete block in buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (cleanLine.startsWith('data: ')) {
            const dataJSON = cleanLine.substring(6);
            if (dataJSON.trim() === '') continue;
            
            try {
              const parsed = JSON.parse(dataJSON);
              if (parsed.type === 'steps') {
                setStreamSteps(parsed.data);
              } else if (parsed.type === 'content') {
                setStreamContent(prev => prev + parsed.data);
              } else if (parsed.type === 'metadata') {
                setStreamCitations(parsed.data.citations || []);
                setStreamConfidence(parsed.data.confidence);
                setStreamRewritten(parsed.data.query_rewritten || null);
              }
            } catch (err) {
              console.error("JSON parse error on stream line", err);
            }
          }
        }
      }

      // Sync state back to list
      await fetchMessages();
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I encountered a connection error while trying to generate the answer. Please check if the backend is running and that your Gemini API key is valid.",
        confidence: 0,
        steps: [{ type: 'error', message: 'Failed to complete server connection.' }]
      }]);
    } finally {
      setIsGenerating(false);
      setStreamContent('');
      setStreamCitations([]);
      setStreamConfidence(null);
      setStreamSteps([]);
      setStreamRewritten(null);
    }
  };

  const handleExport = () => {
    const token = localStorage.getItem('docutrust_token');
    window.open(`${API_BASE_URL}/api/chat/export/${sessionId}?token=${token}`, '_blank');
  };

  const toggleDiagnostics = (index: number) => {
    setExpandedDiagnostics(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getConfidenceColor = (score?: number) => {
    if (!score) return 'bg-gray-500';
    if (score >= 80) return 'bg-green-500';
    if (score >= 50) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const renderDiagnosticSteps = (stepsList: Step[], rewritten: string | null | undefined) => {
    return (
      <div className="mt-3 p-4 bg-black/40 rounded-xl border border-white/5 space-y-2.5 text-xs font-mono">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-blue-400 font-semibold mb-1">
          <Brain size={14} /> RAG Pipeline Execution Flow
        </div>
        {stepsList.map((step, idx) => (
          <div key={idx} className="flex gap-2.5 items-start">
            <span className="text-gray-600 shrink-0">[{idx + 1}]</span>
            <div>
              <span className={`font-semibold mr-1.5 ${
                step.type === 'grade' ? 'text-cyan-400' :
                step.type === 'warning' ? 'text-amber-400' :
                step.type === 'rewrite' ? 'text-purple-400' :
                step.type === 'error' ? 'text-red-400' :
                'text-gray-400'
              }`}>
                {step.type.toUpperCase()}:
              </span>
              <span className="text-gray-300">{step.message}</span>
            </div>
          </div>
        ))}
        {rewritten && (
          <div className="pt-2 border-t border-white/5 text-purple-300">
            <span className="font-semibold text-purple-400">Optimization Rule:</span> Query expanded into vector-synonyms to boost retrieval scores.
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#0d0e16]/80 border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="px-6 py-4 bg-[#11131e]/90 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
          <div>
            <h2 className="text-[15px] font-bold text-white truncate max-w-sm">{sessionTitle}</h2>
            <p className="text-xs text-gray-500">Advanced Self-Correcting RAG Mode Active</p>
          </div>
        </div>
        
        {messages.length > 0 && (
          <button 
            onClick={handleExport}
            className="glass-btn-secondary px-3.5 py-2 text-xs flex items-center gap-2 text-gray-300 hover:text-white"
          >
            <Download size={14} /> Export PDF
          </button>
        )}
      </div>

      {/* Chat Display */}
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-6 space-y-6"
      >
        {messages.length === 0 && !isGenerating && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-500/10 to-violet-500/10 border border-white/5 flex items-center justify-center text-blue-400 mb-6 shadow-xl shadow-blue-500/5">
              <Bot size={30} />
            </div>
            <h3 className="text-lg font-bold text-gray-200 mb-2">Ask DocuTrust AI</h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-6">
              Pose questions referencing your uploaded files. The engine will retrieve documents, run validation, self-correct if required, and output accurate, cited answers.
            </p>
            <div className="grid grid-cols-1 gap-3 w-full">
              <button 
                onClick={() => setInputText("What are the key conclusions or findings in the uploaded documents?")}
                className="glass-panel text-left p-3.5 rounded-xl text-xs hover:border-blue-500/25 transition-all text-gray-400 hover:text-white flex items-center gap-2"
              >
                <Sparkles size={13} className="text-violet-400 shrink-0" />
                "What are the key conclusions in the uploaded documents?"
              </button>
              <button 
                onClick={() => setInputText("Summarize the main points discussed in the text.")}
                className="glass-panel text-left p-3.5 rounded-xl text-xs hover:border-blue-500/25 transition-all text-gray-400 hover:text-white flex items-center gap-2"
              >
                <Sparkles size={13} className="text-blue-400 shrink-0" />
                "Summarize the main points discussed in the text."
              </button>
            </div>
          </div>
        )}

        {/* Existing Messages */}
        {messages.map((msg, index) => (
          <div 
            key={index}
            className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {/* Bot Avatar */}
            {msg.role === 'assistant' && (
              <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-lg">
                <Bot size={18} />
              </div>
            )}

            <div className={`max-w-[75%] rounded-2xl px-5 py-4 ${
              msg.role === 'user'
                ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-500/20 shadow-md shadow-blue-500/5 text-white'
                : 'glass-panel text-gray-200'
            }`}>
              {/* Heading for AI Response */}
              {msg.role === 'assistant' && (
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-white tracking-wide">DocuTrust Assistant</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-white/10"></span>
                    <div className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${getConfidenceColor(msg.confidence)}`}></span>
                      <span className="text-[11px] text-gray-400 font-semibold">
                        {(msg.confidence || 100).toFixed(0)}% confidence
                      </span>
                    </div>
                  </div>
                  
                  {msg.steps && msg.steps.length > 0 && (
                    <button 
                      onClick={() => toggleDiagnostics(index)}
                      className="text-[11px] text-gray-400 hover:text-blue-400 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {expandedDiagnostics[index] ? 'Hide Diagnostics' : 'Diagnostics'}
                      {expandedDiagnostics[index] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                  )}
                </div>
              )}

              {/* Message Content */}
              <div className="text-[14.5px] leading-relaxed whitespace-pre-wrap select-text markdown-content">
                {msg.content}
              </div>

              {/* Accordion Diagnostics */}
              {msg.role === 'assistant' && msg.steps && msg.steps.length > 0 && expandedDiagnostics[index] && (
                renderDiagnosticSteps(msg.steps, msg.query_rewritten)
              )}

              {/* Citations block */}
              {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/5">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">Sources Cited:</span>
                  <div className="flex flex-wrap gap-2">
                    {msg.citations.map((cite) => (
                      <button 
                        key={cite.id}
                        onClick={() => setActiveSourceDetail(cite)}
                        className="bg-white/3 hover:bg-white/7 border border-white/5 hover:border-white/10 px-2.5 py-1 rounded-lg text-xs text-gray-400 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <span className="font-bold text-blue-400">[{cite.id}]</span>
                        <span className="truncate max-w-[120px]">{cite.source}</span>
                        <span className="text-gray-600">p.{cite.page}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar */}
            {msg.role === 'user' && (
              <div className="h-9 w-9 rounded-xl bg-violet-600/10 border border-violet-500/20 text-violet-400 flex items-center justify-center shrink-0 shadow-lg">
                <User size={18} />
              </div>
            )}
          </div>
        ))}

        {/* Streaming / Generation Bubble */}
        {isGenerating && (streamContent || streamSteps.length > 0) && (
          <div className="flex gap-4 justify-start">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-lg">
              <Bot size={18} className="animate-pulse" />
            </div>

            <div className="max-w-[75%] rounded-2xl px-5 py-4 glass-panel text-gray-200">
              <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-white tracking-wide">Synthesizing Answer</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-white/10"></span>
                  <span className="text-[11px] text-gray-400 animate-pulse">Streaming Response...</span>
                </div>
                
                {streamSteps.length > 0 && (
                  <button 
                    onClick={() => toggleDiagnostics(999)}
                    className="text-[11px] text-gray-400 hover:text-blue-400 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {expandedDiagnostics[999] ? 'Hide Diagnostics' : 'Diagnostics'}
                    {expandedDiagnostics[999] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                )}
              </div>

              {/* Streaming Content */}
              {streamContent ? (
                <div className="text-[14.5px] leading-relaxed whitespace-pre-wrap select-text markdown-content">
                  {streamContent}
                  <span className="inline-block w-1.5 h-4 ml-0.5 bg-blue-500 animate-pulse"></span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-xs text-gray-400 my-2">
                  <div className="h-3 w-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  Executing retrieval logic...
                </div>
              )}

              {/* Streaming Diagnostics */}
              {streamSteps.length > 0 && expandedDiagnostics[999] && (
                renderDiagnosticSteps(streamSteps, streamRewritten)
              )}

              {/* Citations Preview */}
              {streamCitations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/5">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">Sources Cited:</span>
                  <div className="flex flex-wrap gap-2">
                    {streamCitations.map((cite) => (
                      <div 
                        key={cite.id}
                        className="bg-white/3 border border-white/5 px-2.5 py-1 rounded-lg text-xs text-gray-400 flex items-center gap-1.5"
                      >
                        <span className="font-bold text-blue-400">[{cite.id}]</span>
                        <span className="truncate max-w-[120px]">{cite.source}</span>
                        <span className="text-gray-600">p.{cite.page}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Loading Spinner when generating is starting */}
        {isGenerating && !streamContent && streamSteps.length === 0 && (
          <div className="flex gap-4 justify-start">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-lg">
              <Bot size={18} />
            </div>
            <div className="p-4 glass-panel rounded-2xl flex items-center gap-3">
              <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs text-gray-400">DocuTrust is reading documents...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form 
        onSubmit={handleSend}
        className="p-4 bg-[#11131e]/90 border-t border-white/5 flex gap-3"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask a question about the uploaded documents..."
          disabled={isGenerating}
          className="flex-1 glass-input focus:ring-blue-500/30"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isGenerating}
          className="glass-btn-primary p-3 rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed"
        >
          <Send size={18} />
        </button>
      </form>

      {/* Source Detail Modal (Retractable Panel) */}
      {activeSourceDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 bg-[#11131e] border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                  {activeSourceDetail.id}
                </span>
                <h3 className="text-sm font-bold text-white truncate max-w-xs">{activeSourceDetail.source}</h3>
                <span className="text-xs text-gray-500">Page {activeSourceDetail.page}</span>
              </div>
              <button 
                onClick={() => setActiveSourceDetail(null)}
                className="text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto text-sm text-gray-300 leading-relaxed font-sans bg-black/20 select-text max-h-[50vh]">
              "{activeSourceDetail.text}"
            </div>
            
            <div className="px-6 py-3.5 bg-[#11131e] border-t border-white/5 flex justify-end gap-3">
              <button 
                onClick={() => setActiveSourceDetail(null)}
                className="glass-btn-secondary py-2 px-5 text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
