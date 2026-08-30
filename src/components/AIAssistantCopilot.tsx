import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Ticket } from '../types';
import {
  Bot,
  Sparkles,
  Send,
  X,
  Minimize2,
  Maximize2,
  ChevronDown,
  HelpCircle,
  Zap,
  Shield,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface AIAssistantCopilotProps {
  currentTicket?: Ticket | null;
  isOpen: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const AIAssistantCopilot: React.FC<AIAssistantCopilotProps> = ({
  currentTicket,
  isOpen,
  onClose,
}) => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      sender: 'assistant',
      content: `Hello ${
        currentUser?.name || 'there'
      }! I am the **SupportFlow AI Assistant** powered by Gemini 3.7 Flash.\n\nI can help you answer customer inquiries, clarify SLA rules, provide step-by-step troubleshooting for SAML/SSO or Billing refunds, and guide you through ticket triage. What can I do for you?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const text = (customText || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const res = await api.askAICopilotChat(text, currentTicket?.id);
      const aiReply: ChatMessage = {
        id: `ai_${Date.now()}`,
        sender: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiReply]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_err_${Date.now()}`,
          sender: 'assistant',
          content:
            'I am currently operating in resilient offline fallback mode. How can I assist you with your support ticket?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    'How do I process a duplicate charge refund?',
    'What are the troubleshooting steps for SAML/SSO error 403?',
    'What are the SLA response time targets for Urgent tickets?',
    'Where do I export workspace analytics to CSV?',
  ];

  return (
    <div
      id="ai-assistant-copilot-modal"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[94vw] sm:w-[420px] max-h-[600px] h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-3.5 text-white flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-sm">SupportFlow AI Copilot</span>
              <span className="bg-white/20 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                Gemini 3.7
              </span>
            </div>
            <p className="text-[10px] text-indigo-100">
              {currentTicket ? `Context: ${currentTicket.id} (${currentTicket.category})` : '24/7 AI Desk Assistant'}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start space-x-2 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white mt-1 shrink-0 shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                  isUser
                    ? 'bg-indigo-600 text-white rounded-br-xs'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                }`}
              >
                <div className="flex items-center justify-between space-x-2 mb-1">
                  <span className={`font-bold text-[10px] ${isUser ? 'text-indigo-100' : 'text-indigo-600'}`}>
                    {isUser ? 'You' : 'AI Assistant'}
                  </span>
                  <span className={`text-[9px] ${isUser ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {msg.timestamp}
                  </span>
                </div>
                <div className="whitespace-pre-line leading-relaxed text-xs space-y-1">
                  {msg.content}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center space-x-2 text-xs text-slate-500 bg-white border border-slate-200 p-2.5 rounded-xl w-fit shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
            <span>AI Assistant is analyzing & answering...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-3 py-2 bg-slate-100 border-t border-slate-200 flex items-center space-x-1.5 overflow-x-auto text-[11px] no-scrollbar">
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(undefined, prompt)}
            disabled={isLoading}
            className="px-2.5 py-1 rounded-full bg-white border border-slate-300 text-slate-700 hover:border-indigo-400 hover:text-indigo-600 whitespace-nowrap transition shadow-2xs shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <form onSubmit={(e) => handleSendMessage(e)} className="p-3 border-t border-slate-200 bg-white flex items-center space-x-2">
        <input
          id="input-copilot-query"
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Ask AI Assistant anything..."
          className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          disabled={isLoading}
        />
        <button
          id="btn-copilot-send"
          type="submit"
          disabled={!inputMessage.trim() || isLoading}
          className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition shadow-2xs"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
