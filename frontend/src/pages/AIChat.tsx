import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Loader, 
  ChevronRight,
  HelpCircle,
  Bot
} from 'lucide-react';
import api from '../services/api';
import { ChatWindow } from '../components/ChatWindow';

interface ChatSession {
  id: string;
  title: string;
  created_at: string;
}

export const AIChat: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async (selectNewId?: string) => {
    try {
      const res = await api.get('/api/chat/sessions');
      setSessions(res.data);
      if (res.data.length > 0) {
        if (selectNewId) {
          const found = res.data.find((s: ChatSession) => s.id === selectNewId);
          if (found) setActiveSession(found);
        } else if (!activeSession) {
          setActiveSession(res.data[0]);
        }
      } else {
        setActiveSession(null);
      }
    } catch (err) {
      console.error("Failed to fetch chat sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewSession = async () => {
    setCreateLoading(true);
    const sessionCount = sessions.length + 1;
    try {
      const res = await api.post('/api/chat/sessions', {
        title: `Chat Session #${sessionCount}`
      });
      await fetchSessions(res.data.id);
    } catch (err) {
      console.error("Failed to create new session:", err);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this conversation thread?")) return;

    try {
      await api.delete(`/api/chat/sessions/${id}`);
      if (activeSession?.id === id) {
        setActiveSession(null);
      }
      setSessions(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader size={30} className="text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6 overflow-hidden">
      {/* Sessions list panel */}
      <div className="w-80 shrink-0 glass-panel flex flex-col justify-between rounded-2xl overflow-hidden">
        <div>
          <div className="p-4 border-b border-white/5">
            <button
              onClick={handleNewSession}
              disabled={createLoading}
              className="w-full glass-btn-primary py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {createLoading ? (
                <Loader size={16} className="animate-spin text-white" />
              ) : (
                <>
                  <Plus size={16} /> New Conversation
                </>
              )}
            </button>
          </div>

          <div className="p-3 overflow-y-auto space-y-1.5 max-h-[calc(100vh-20rem)]">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-2 block mb-2">History threads</span>
            
            {sessions.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">No conversations created yet.</p>
            ) : (
              sessions.map((sess) => (
                <div
                  key={sess.id}
                  onClick={() => setActiveSession(sess)}
                  className={`group w-full flex items-center justify-between px-3 py-3 rounded-xl cursor-pointer transition-all duration-150 border text-xs font-semibold ${
                    activeSession?.id === sess.id
                      ? 'bg-blue-600/10 text-blue-400 border-blue-500/20'
                      : 'text-gray-400 hover:text-white bg-transparent border-transparent hover:bg-white/3'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MessageSquare size={14} className="shrink-0" />
                    <span className="truncate">{sess.title}</span>
                  </div>
                  
                  <button
                    onClick={(e) => handleDeleteSession(e, sess.id)}
                    className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-1 rounded transition-opacity cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 bg-black/10 border-t border-white/5 text-[10px] text-gray-500 flex items-center gap-1.5 leading-normal">
          <HelpCircle size={12} />
          <span>Select threads to continue chat. Export history to PDF anytime.</span>
        </div>
      </div>

      {/* Main chat window container */}
      <div className="flex-1 h-full min-w-0">
        {activeSession ? (
          <ChatWindow 
            sessionId={activeSession.id} 
            sessionTitle={activeSession.title} 
          />
        ) : (
          <div className="h-full glass-panel rounded-2xl flex flex-col items-center justify-center text-center p-8">
            <div className="h-14 w-14 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center text-gray-500 mb-4 animate-bounce">
              <Bot size={26} />
            </div>
            <h3 className="text-md font-bold text-gray-200 mb-1.5">No Active Thread</h3>
            <p className="text-xs text-gray-500 max-w-sm mb-6 leading-relaxed">
              Create a new conversation workspace or select an existing item in the left side bar panel.
            </p>
            <button 
              onClick={handleNewSession}
              className="glass-btn-secondary py-2 px-5 text-xs font-semibold"
            >
              Start Conversation Thread
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
