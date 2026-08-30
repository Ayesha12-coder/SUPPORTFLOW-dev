import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getSocket, joinTicketRoom, leaveTicketRoom, sendTypingStatus } from '../services/socket';
import type { Ticket, TicketMessage, TicketStatus, TicketCategory, TicketPriority } from '../types';
import {
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Shield,
  Lock,
  RotateCcw,
  Check,
  Bot,
  ChevronRight,
  Flame,
  FileText,
  Activity,
  MessageSquare,
  Wand2,
  X,
  RefreshCw,
} from 'lucide-react';

interface TicketDetailViewProps {
  ticket: Ticket;
  onTicketUpdated: (updatedTicket: Ticket) => void;
  onOpenTriageModal: (ticket: Ticket) => void;
  onBack?: () => void;
}

export const TicketDetailView: React.FC<TicketDetailViewProps> = ({
  ticket,
  onTicketUpdated,
  onOpenTriageModal,
  onBack,
}) => {
  const { currentUser } = useAuth();
  const isAgentOrAdmin = currentUser?.role === 'agent' || currentUser?.role === 'admin';

  // Tabs: Chat vs Activity Log
  const [activeViewTab, setActiveViewTab] = useState<'chat' | 'activity'>('chat');

  // Messaging state
  const [messageInput, setMessageInput] = useState<string>('');
  const [isInternalNote, setIsInternalNote] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Resolution Modal State
  const [showResolveModal, setShowResolveModal] = useState<boolean>(false);
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [resolutionError, setResolutionError] = useState<string>('');
  const [isGeneratingSummary, setIsGeneratingSummary] = useState<boolean>(false);

  // Reopen Modal State
  const [showReopenModal, setShowReopenModal] = useState<boolean>(false);
  const [reopenReason, setReopenReason] = useState<string>('');
  const [isReopening, setIsReopening] = useState<boolean>(false);

  // AI Smart Draft State
  const [isGeneratingDraft, setIsGeneratingDraft] = useState<boolean>(false);
  const [draftTone, setDraftTone] = useState<string>('empathetic_and_clear');
  const [isAskingAI, setIsAskingAI] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [ticket.messages, activeViewTab]);

  // Real-time socket room management
  useEffect(() => {
    const socket = getSocket();
    joinTicketRoom(ticket.id);

    const handleNewMessage = ({ ticketId, message }: { ticketId: string; message: TicketMessage }) => {
      if (ticketId === ticket.id) {
        onTicketUpdated({
          ...ticket,
          messages: [...ticket.messages.filter((m) => m.id !== message.id), message],
        });
      }
    };

    const handleTicketUpdate = (updated: Ticket) => {
      if (updated.id === ticket.id) {
        onTicketUpdated(updated);
      }
    };

    const handleTypingStatus = ({
      ticketId,
      userName,
      isTyping,
    }: {
      ticketId: string;
      userName: string;
      isTyping: boolean;
    }) => {
      if (ticketId === ticket.id) {
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (isTyping) {
            next[userName] = userName;
          } else {
            delete next[userName];
          }
          return next;
        });
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('ticket:updated', handleTicketUpdate);
    socket.on('typing:status', handleTypingStatus);

    return () => {
      leaveTicketRoom(ticket.id);
      socket.off('message:new', handleNewMessage);
      socket.off('ticket:updated', handleTicketUpdate);
      socket.off('typing:status', handleTypingStatus);
    };
  }, [ticket.id, ticket, onTicketUpdated]);

  // Handle typing indicator
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageInput(e.target.value);
    if (!currentUser) return;

    sendTypingStatus(ticket.id, currentUser.name, currentUser.role, true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTypingStatus(ticket.id, currentUser.name, currentUser.role, false);
    }, 1500);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || isSending) return;

    setIsSending(true);
    try {
      if (currentUser) {
        sendTypingStatus(ticket.id, currentUser.name, currentUser.role, false);
      }
      await api.sendMessage(ticket.id, {
        content: messageInput.trim(),
        isInternalNote,
      });
      setMessageInput('');
      setIsInternalNote(false);
    } catch (err: any) {
      alert(err.message || 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  // AI Smart Draft Reply Generator
  const handleGenerateAIDraft = async () => {
    setIsGeneratingDraft(true);
    try {
      const res = await api.generateAIDraft(ticket.id, draftTone);
      if (res.draft) {
        setMessageInput(res.draft);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to generate AI reply');
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  // AI Instant Assistant Direct Answer
  const handleAskAIAssistant = async () => {
    setIsAskingAI(true);
    try {
      const res = await api.askAIAssistantReply(ticket.id, {
        prompt: messageInput.trim() || undefined,
        tone: draftTone,
      });
      if (res.message) {
        onTicketUpdated({
          ...ticket,
          messages: [...ticket.messages.filter((m) => m.id !== res.message.id), res.message],
        });
      }
      setMessageInput('');
    } catch (err: any) {
      alert(err.message || 'Failed to get AI assistant answer');
    } finally {
      setIsAskingAI(false);
    }
  };

  // Generate AI Resolution Summary
  const handleGenerateResolutionSummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const res = await api.generateResolutionSummary(ticket.id);
      if (res.summary) {
        setResolutionNote(res.summary);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to generate summary');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Handle Status Transitions
  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (newStatus === 'Resolved') {
      setShowResolveModal(true);
      return;
    }

    try {
      const updated = await api.updateStatus(ticket.id, newStatus);
      onTicketUpdated(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  // Confirm Resolve
  const handleConfirmResolve = async () => {
    if (!resolutionNote.trim()) {
      setResolutionError('A resolution note is required to resolve this ticket.');
      return;
    }
    setResolutionError('');
    setIsResolving(true);

    try {
      const updated = await api.updateStatus(ticket.id, 'Resolved', resolutionNote.trim());
      onTicketUpdated(updated);
      setShowResolveModal(false);
      setResolutionNote('');

      // Confetti celebration!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#4f46e5', '#10b981', '#f59e0b'],
        });
      } catch (e) {
        // ignore
      }
    } catch (err: any) {
      setResolutionError(err.message || 'Failed to resolve ticket');
    } finally {
      setIsResolving(false);
    }
  };

  // Confirm Reopen
  const handleConfirmReopen = async () => {
    setIsReopening(true);
    try {
      const updated = await api.reopenTicket(ticket.id, reopenReason.trim());
      onTicketUpdated(updated);
      setShowReopenModal(false);
      setReopenReason('');
    } catch (err: any) {
      alert(err.message || 'Failed to reopen ticket');
    } finally {
      setIsReopening(false);
    }
  };

  const getPriorityBadgeClass = (p: TicketPriority) => {
    switch (p) {
      case 'Urgent':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'High':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Low':
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadgeClass = (s: TicketStatus) => {
    switch (s) {
      case 'New':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Assigned':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'In Progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Resolved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
  };

  const isResolved = ticket.status === 'Resolved';
  const filteredMessages = ticket.messages.filter((m) => {
    if (!isAgentOrAdmin && m.isInternalNote) return false;
    return true;
  });

  return (
    <div id={`ticket-detail-${ticket.id}`} className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)] min-h-[600px] overflow-hidden">
      {/* Top Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              {onBack && (
                <button
                  onClick={onBack}
                  className="sm:hidden text-xs font-semibold text-indigo-600 hover:text-indigo-800 p-1"
                >
                  ← Back
                </button>
              )}
              <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-200 text-slate-800">
                {ticket.id}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(ticket.status)}`}>
                {ticket.status}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getPriorityBadgeClass(ticket.priority)}`}>
                {ticket.priority} Priority
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                {ticket.category}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">{ticket.subject}</h2>
            <div className="flex items-center space-x-3 text-xs text-slate-500">
              <span>Opened by <strong className="text-slate-700">{ticket.customerName}</strong> ({ticket.customerEmail})</span>
              <span>•</span>
              <span>Created {new Date(ticket.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
              {ticket.assignedAgentName && (
                <>
                  <span>•</span>
                  <span>Assigned to <strong className="text-indigo-600">{ticket.assignedAgentName}</strong></span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons & Status Progression */}
          <div className="flex items-center space-x-2">
            {isAgentOrAdmin && (
              <>
                {ticket.aiTriage.status === 'pending_review' ? (
                  <button
                    id="btn-trigger-review-triage"
                    onClick={() => onOpenTriageModal(ticket)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 transition shadow-xs flex items-center space-x-1.5 animate-pulse"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Review AI Triage</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onOpenTriageModal(ticket)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center space-x-1.5"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>AI Triage Info</span>
                  </button>
                )}

                {/* Workflow Status Dropdown / Buttons */}
                {!isResolved ? (
                  <div className="flex items-center space-x-1 bg-white border border-slate-300 rounded-lg p-1">
                    {(['Assigned', 'In Progress'] as TicketStatus[]).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleStatusChange(st)}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                          ticket.status === st
                            ? 'bg-slate-900 text-white font-semibold shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      id="btn-resolve-ticket"
                      onClick={() => setShowResolveModal(true)}
                      className="px-3 py-1 rounded text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-xs flex items-center space-x-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  </div>
                ) : (
                  <button
                    id="btn-reopen-ticket"
                    onClick={() => setShowReopenModal(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition flex items-center space-x-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reopen Ticket</span>
                  </button>
                )}
              </>
            )}

            {!isAgentOrAdmin && isResolved && (
              <button
                id="btn-customer-reopen"
                onClick={() => setShowReopenModal(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition flex items-center space-x-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen Ticket</span>
              </button>
            )}
          </div>
        </div>

        {/* Workflow Progression Stepper */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-500 font-medium">Workflow:</span>
            {(['New', 'Assigned', 'In Progress', 'Resolved'] as TicketStatus[]).map((step, idx) => {
              const statusOrder: Record<TicketStatus, number> = {
                New: 1,
                Assigned: 2,
                'In Progress': 3,
                Resolved: 4,
              };
              const isCurrent = ticket.status === step;
              const isPast = statusOrder[ticket.status] >= statusOrder[step];

              return (
                <React.Fragment key={step}>
                  <div
                    className={`flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                      isCurrent
                        ? 'bg-indigo-600 text-white'
                        : isPast
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isPast && !isCurrent ? <Check className="w-3 h-3" /> : null}
                    <span>{step}</span>
                  </div>
                  {idx < 3 && <ChevronRight className="w-3 h-3 text-slate-300" />}
                </React.Fragment>
              );
            })}
          </div>

          {/* Chat vs Activity Log tab */}
          <div className="flex items-center space-x-1 bg-slate-200/70 p-0.5 rounded-lg text-xs font-medium">
            <button
              onClick={() => setActiveViewTab('chat')}
              className={`px-2.5 py-1 rounded-md transition flex items-center space-x-1 ${
                activeViewTab === 'chat'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Conversation ({ticket.messages.length})</span>
            </button>
            <button
              onClick={() => setActiveViewTab('activity')}
              className={`px-2.5 py-1 rounded-md transition flex items-center space-x-1 ${
                activeViewTab === 'activity'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Audit Log ({ticket.activityLog.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Triage Banner if Pending Review */}
      {isAgentOrAdmin && ticket.aiTriage.status === 'pending_review' && (
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-amber-900">
            <Sparkles className="w-4 h-4 text-amber-600 animate-spin" />
            <span>
              <strong>AI Triage Ready:</strong> Gemini suggests <strong>{ticket.aiTriage.suggestedCategory}</strong> ({ticket.aiTriage.suggestedPriority} Priority) with {(ticket.aiTriage.confidenceScore * 100).toFixed(0)}% confidence.
            </span>
          </div>
          <button
            onClick={() => onOpenTriageModal(ticket)}
            className="px-3 py-1 rounded-md text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 transition"
          >
            Review & Finalize
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/40">
        {activeViewTab === 'activity' ? (
          /* Activity Audit Log */
          <div className="max-w-2xl mx-auto space-y-3 py-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Ticket Lifecycle Audit Log
            </h3>
            {ticket.activityLog.map((act) => (
              <div
                key={act.id}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex items-start space-x-3"
              >
                <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 mt-0.5">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{act.action}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(act.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{act.details}</p>
                  <p className="text-[10px] text-slate-400 mt-1">By: {act.performedBy}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Real-time Message Stream */
          <div className="space-y-4">
            {filteredMessages.map((msg) => {
              const isMe = msg.senderId === currentUser?.id;
              const isSystem = msg.senderRole === 'system';
              const isInternal = msg.isInternalNote;
              const isAI = msg.isAIAssistant || msg.senderId === 'usr_ai_assistant' || msg.senderName.includes('AI Assistant');

              if (isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center my-3">
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-4 py-2 rounded-xl shadow-xs max-w-lg text-center">
                      <div className="font-bold flex items-center justify-center space-x-1.5 mb-0.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>System Notice</span>
                      </div>
                      <p className="whitespace-pre-line text-[11px]">{msg.content}</p>
                      <span className="text-[9px] text-emerald-700/70 block mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              }

              if (isAI) {
                return (
                  <div key={msg.id} className="flex items-start space-x-2.5 my-2 justify-start">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 mt-1 shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="max-w-2xl bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/50 border border-indigo-200 rounded-2xl rounded-tl-xs p-4 shadow-xs">
                      <div className="flex items-center justify-between space-x-2 mb-2 pb-1.5 border-b border-indigo-100/80">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-extrabold text-indigo-950">SupportFlow AI Assistant</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                            <Sparkles className="w-3 h-3 mr-1 text-indigo-600" />
                            Gemini 3.7 Flash
                          </span>
                        </div>
                        <span className="text-[10px] text-indigo-400 font-medium">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                        {msg.content}
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-indigo-100/60 flex items-center justify-between text-[10px] text-indigo-600">
                        <span>✨ Instant AI Support Solution</span>
                        <span>Human-in-the-Loop verified</span>
                      </div>
                    </div>
                  </div>
                );
              }

              if (isInternal) {
                return (
                  <div key={msg.id} className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 my-2">
                    <div className="flex items-center justify-between text-xs text-amber-900 font-semibold mb-1">
                      <div className="flex items-center space-x-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-700" />
                        <span>Internal Team Note (Private) • {msg.senderName}</span>
                      </div>
                      <span className="text-[10px] text-amber-700/80">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-amber-950 whitespace-pre-line leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex items-end space-x-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <img
                      src={msg.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={msg.senderName}
                      className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 mb-1"
                    />
                  )}

                  <div
                    className={`max-w-xl rounded-2xl px-4 py-3 shadow-xs ${
                      isMe
                        ? 'bg-indigo-600 text-white rounded-br-xs'
                        : msg.senderRole === 'agent'
                        ? 'bg-white border border-indigo-200 text-slate-900 rounded-bl-xs'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between space-x-3 mb-1">
                      <span
                        className={`text-[11px] font-bold ${
                          isMe ? 'text-indigo-100' : msg.senderRole === 'agent' ? 'text-indigo-600' : 'text-slate-700'
                        }`}
                      >
                        {msg.senderName} {msg.senderRole === 'agent' ? '(Support Agent)' : ''}
                      </span>
                      <span
                        className={`text-[10px] ${
                          isMe ? 'text-indigo-200' : 'text-slate-400'
                        }`}
                      >
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs whitespace-pre-line leading-relaxed">{msg.content}</p>
                  </div>

                  {isMe && (
                    <img
                      src={currentUser?.avatar}
                      alt={currentUser?.name}
                      className="w-7 h-7 rounded-full object-cover ring-1 ring-indigo-200 mb-1"
                    />
                  )}
                </div>
              );
            })}

            {/* Real-time Typing Indicator */}
            {Object.keys(typingUsers).length > 0 && (
              <div className="flex items-center space-x-2 text-xs text-slate-500 italic bg-white/80 border border-slate-200 w-fit px-3 py-1.5 rounded-full shadow-xs animate-pulse">
                <span className="flex space-x-1">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                </span>
                <span>
                  {Object.keys(typingUsers).join(', ')} {Object.keys(typingUsers).length > 1 ? 'are' : 'is'} typing...
                </span>
              </div>
            )}

            {/* AI Assistant Generating Indicator */}
            {isAskingAI && (
              <div className="flex items-start space-x-2.5 my-2 justify-start animate-pulse">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 mt-1 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3.5 text-xs text-indigo-950 flex items-center space-x-2 shadow-xs">
                  <Sparkles className="w-4 h-4 text-indigo-600 animate-spin" />
                  <span className="font-semibold">SupportFlow AI Assistant is generating an intelligent response (Gemini 3.7 Flash)...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Reply Toolbar & Input Area */}
      <div className="p-4 border-t border-slate-200 bg-white">
        {isResolved ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center space-x-2 text-emerald-700 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>This ticket has been marked as Resolved</span>
            </div>
            {ticket.resolutionNote && (
              <p className="text-xs text-slate-600 mt-1 max-w-xl mx-auto italic">
                "{ticket.resolutionNote}"
              </p>
            )}
            <p className="text-xs text-slate-500 mt-2">
              To post further messages or follow up, please click <strong>Reopen Ticket</strong>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="space-y-3">
            {/* Customer Instant AI Assistant Bar */}
            {!isAgentOrAdmin && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 p-2.5 rounded-xl border border-indigo-200 shadow-2xs">
                <div className="flex items-center space-x-2">
                  <Bot className="w-4 h-4 text-indigo-600" />
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-bold text-indigo-950">SupportFlow AI Assistant</span>
                      <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-indigo-200 text-indigo-800">
                        Gemini 3.7 Flash
                      </span>
                    </div>
                    <p className="text-[10px] text-indigo-600 hidden sm:block">
                      Need an immediate answer or troubleshooting guide?
                    </p>
                  </div>
                </div>

                <button
                  id="btn-customer-ask-ai"
                  type="button"
                  onClick={handleAskAIAssistant}
                  disabled={isAskingAI}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 transition shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAskingAI ? 'animate-spin' : ''}`} />
                  <span>{isAskingAI ? 'Answering...' : '⚡ Ask AI Assistant to Answer'}</span>
                </button>
              </div>
            )}

            {/* Agent AI Smart Assistant Controls */}
            {isAgentOrAdmin && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/60 p-2 rounded-xl border border-indigo-100">
                <div className="flex items-center space-x-2">
                  <button
                    id="btn-ai-smart-draft"
                    type="button"
                    onClick={handleGenerateAIDraft}
                    disabled={isGeneratingDraft}
                    className="px-3 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <Wand2 className={`w-3.5 h-3.5 ${isGeneratingDraft ? 'animate-spin' : ''}`} />
                    <span>{isGeneratingDraft ? 'Generating Smart Reply...' : 'AI Smart Draft'}</span>
                  </button>

                  <button
                    id="btn-agent-instant-ai-reply"
                    type="button"
                    onClick={handleAskAIAssistant}
                    disabled={isAskingAI}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-violet-600 text-white hover:bg-violet-700 transition shadow-xs flex items-center space-x-1 disabled:opacity-50"
                    title="Send immediate AI Assistant reply to ticket"
                  >
                    <Sparkles className={`w-3 h-3 ${isAskingAI ? 'animate-spin' : ''}`} />
                    <span>Instant AI Reply</span>
                  </button>

                  <select
                    value={draftTone}
                    onChange={(e) => setDraftTone(e.target.value)}
                    className="text-xs bg-white border border-indigo-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-hidden"
                  >
                    <option value="empathetic_and_clear">Empathetic & Clear</option>
                    <option value="concise_and_direct">Concise & Direct</option>
                    <option value="technical_and_detailed">Technical & Step-by-Step</option>
                    <option value="formal_apology">Formal Resolution & Apology</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <label className="inline-flex items-center space-x-1.5 text-xs text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="w-3.5 h-3.5 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
                    />
                    <span className={isInternalNote ? 'text-amber-800 font-bold' : ''}>
                      Internal Team Note
                    </span>
                  </label>
                </div>
              </div>
            )}

            <div className="flex items-end space-x-2">
              <div className="flex-1 relative">
                <textarea
                  id="input-ticket-message"
                  value={messageInput}
                  onChange={handleInputChange}
                  placeholder={
                    isInternalNote
                      ? 'Write a private internal note for agents (customers will NOT see this)...'
                      : isAgentOrAdmin
                      ? 'Type your reply to the customer (or click AI Smart Draft)...'
                      : 'Type your message or follow-up question here...'
                  }
                  rows={2}
                  className={`w-full text-xs rounded-xl p-3 border resize-none focus:outline-hidden focus:ring-2 transition ${
                    isInternalNote
                      ? 'bg-amber-50/50 border-amber-300 focus:ring-amber-500 text-amber-950'
                      : 'bg-white border-slate-300 focus:ring-indigo-500 text-slate-900'
                  }`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                />
              </div>

              <button
                id="btn-send-message"
                type="submit"
                disabled={!messageInput.trim() || isSending}
                className={`p-3 rounded-xl font-semibold text-white transition flex items-center justify-center shadow-sm ${
                  isInternalNote
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Mandatory Business Rule: Resolution Modal with Resolution Note */}
      {showResolveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-gradient-to-r from-emerald-700 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-200" />
                <h3 className="font-bold text-base">Resolve Ticket {ticket.id}</h3>
              </div>
              <button
                onClick={() => setShowResolveModal(false)}
                className="text-emerald-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                <strong>Business Rule Enforced:</strong> A ticket cannot be marked Resolved without a resolution note documenting the solution.
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    Resolution Note <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateResolutionSummary}
                    disabled={isGeneratingSummary}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
                  >
                    <Sparkles className={`w-3 h-3 ${isGeneratingSummary ? 'animate-spin' : ''}`} />
                    <span>{isGeneratingSummary ? 'Summarizing...' : 'AI Generate Summary'}</span>
                  </button>
                </div>
                <textarea
                  id="input-resolution-note"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Explain what steps were taken to resolve this customer issue..."
                  rows={4}
                  className="w-full text-xs rounded-xl p-3 border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                {resolutionError && (
                  <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center">
                    <AlertCircle className="w-3.5 h-3.5 mr-1" />
                    {resolutionError}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-resolve"
                type="button"
                onClick={handleConfirmResolve}
                disabled={isResolving}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isResolving ? 'Resolving...' : 'Confirm & Mark Resolved'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reopen Modal */}
      {showReopenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <RotateCcw className="w-5 h-5 text-rose-400" />
                <h3 className="font-bold text-sm">Reopen Ticket {ticket.id}</h3>
              </div>
              <button
                onClick={() => setShowReopenModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs text-slate-600">
                This will move the ticket back to <strong>In Progress</strong> and unlock conversation replies.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for reopening (optional)
                </label>
                <input
                  type="text"
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="e.g., Issue recurred, payment still pending..."
                  className="w-full text-xs rounded-xl p-3 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-reopen"
                type="button"
                onClick={handleConfirmReopen}
                disabled={isReopening}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition shadow-sm"
              >
                {isReopening ? 'Reopening...' : 'Reopen Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
