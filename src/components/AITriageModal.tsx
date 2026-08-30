import React, { useState } from 'react';
import type { Ticket, TicketCategory, TicketPriority } from '../types';
import {
  Sparkles,
  CheckCircle2,
  Edit3,
  Bot,
  AlertTriangle,
  Flame,
  Clock,
  UserCheck,
  X,
  Check,
  HelpCircle,
} from 'lucide-react';

interface AITriageModalProps {
  ticket: Ticket;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    action: 'accept' | 'edit',
    data?: {
      finalCategory: TicketCategory;
      finalPriority: TicketPriority;
      finalSummary: string;
      assignToSelf: boolean;
    }
  ) => Promise<void>;
}

const CATEGORIES: TicketCategory[] = ['Billing', 'Technical', 'Account', 'Feature Request', 'General'];
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const AITriageModal: React.FC<AITriageModalProps> = ({
  ticket,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const { aiTriage } = ticket;
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [category, setCategory] = useState<TicketCategory>(aiTriage.suggestedCategory);
  const [priority, setPriority] = useState<TicketPriority>(aiTriage.suggestedPriority);
  const [summary, setSummary] = useState<string>(aiTriage.summary);
  const [assignToSelf, setAssignToSelf] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleAccept = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm('accept', {
        finalCategory: aiTriage.suggestedCategory,
        finalPriority: aiTriage.suggestedPriority,
        finalSummary: aiTriage.summary,
        assignToSelf,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveEdit = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm('edit', {
        finalCategory: category,
        finalPriority: priority,
        finalSummary: summary,
        assignToSelf,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityColor = (p: TicketPriority) => {
    switch (p) {
      case 'Urgent':
        return 'bg-rose-50 text-rose-700 border-rose-300 ring-rose-200';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-300 ring-amber-200';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-300 ring-blue-200';
      case 'Low':
        return 'bg-slate-50 text-slate-700 border-slate-300 ring-slate-200';
    }
  };

  const getSentimentBadge = (s: string) => {
    switch (s) {
      case 'Urgent':
      case 'Frustrated':
        return 'bg-rose-100 text-rose-800';
      case 'Positive':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="ai-triage-modal"
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden transform transition-all animate-in fade-in zoom-in-95"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Human-in-the-Loop AI Triage Review
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/40 text-indigo-200 border border-indigo-400/30">
                  {ticket.id}
                </span>
              </div>
              <p className="text-xs text-indigo-200/80">
                Review, calibrate, and approve AI categorization before ticket routing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-indigo-200 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Customer Original Complaint Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center">
                <HelpCircle className="w-3.5 h-3.5 mr-1 text-slate-400" />
                Customer Complaint (Raw Input)
              </span>
              <span className="text-xs text-slate-500 font-medium">{ticket.customerName}</span>
            </div>
            <h4 className="text-sm font-semibold text-slate-900 mb-1">{ticket.subject}</h4>
            <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
              "{ticket.description}"
            </p>
          </div>

          {/* AI Structured Triage Analysis Card */}
          <div className="border border-indigo-100 bg-indigo-50/40 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Bot className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                  Gemini 3.7 Flash Structured Suggestions
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getSentimentBadge(
                    aiTriage.sentiment
                  )}`}
                >
                  Sentiment: {aiTriage.sentiment}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-800">
                  {(aiTriage.confidenceScore * 100).toFixed(0)}% Confidence
                </span>
              </div>
            </div>

            {/* AI Summary */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Executive AI Summary
              </label>
              {isEditing ? (
                <input
                  id="input-triage-summary"
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              ) : (
                <p className="text-xs font-medium text-slate-800 bg-white p-2.5 rounded-lg border border-indigo-100">
                  {summary}
                </p>
              )}
            </div>

            {/* Urgency Reasoning */}
            <div className="text-xs text-slate-600 bg-white/70 p-2.5 rounded-lg border border-slate-200">
              <span className="font-semibold text-slate-700">AI Reasoning: </span>
              {aiTriage.urgencyReasoning}
            </div>

            {/* Category & Priority Review Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category {isEditing && <span className="text-indigo-600">(Select to adjust)</span>}
                </label>
                {isEditing ? (
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        id={`btn-cat-${cat}`}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition ${
                          category === cat
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-800">
                    Category: <span className="text-indigo-600 font-bold ml-1">{category}</span>
                  </div>
                )}
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Priority Level {isEditing && <span className="text-indigo-600">(Select to adjust)</span>}
                </label>
                {isEditing ? (
                  <div className="flex flex-wrap gap-1.5">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p}
                        id={`btn-priority-${p}`}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition ${
                          priority === p
                            ? `${getPriorityColor(p)} ring-2`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold border ${getPriorityColor(
                      priority
                    )}`}
                  >
                    <Flame className="w-3.5 h-3.5 mr-1" />
                    Priority: {priority}
                  </div>
                )}
              </div>
            </div>

            {/* Suggested Draft Reply Preview */}
            {aiTriage.suggestedDraftReply && (
              <div className="pt-2 border-t border-indigo-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  AI Suggested First Response (Pre-drafted)
                </label>
                <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-200 line-clamp-3">
                  "{aiTriage.suggestedDraftReply}"
                </p>
              </div>
            )}
          </div>

          {/* Claim / Assign to self checkbox */}
          <div className="flex items-center space-x-2 pt-2">
            <input
              id="chk-assign-self"
              type="checkbox"
              checked={assignToSelf}
              onChange={(e) => setAssignToSelf(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
            />
            <label htmlFor="chk-assign-self" className="text-xs font-medium text-slate-700 cursor-pointer">
              Assign this ticket to me upon approval and mark as <strong className="text-slate-900">Assigned</strong>
            </label>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-300 transition flex items-center justify-center space-x-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Cancel Custom Edits' : 'Edit / Calibrate AI Suggestions'}</span>
          </button>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition"
            >
              Close
            </button>

            {isEditing ? (
              <button
                id="btn-save-edited-triage"
                type="button"
                onClick={handleSaveEdit}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm flex items-center justify-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : 'Save & Confirm Edits'}</span>
              </button>
            ) : (
              <button
                id="btn-approve-ai-triage"
                type="button"
                onClick={handleAccept}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm flex items-center justify-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Approving...' : 'Approve AI Triage & Finalize'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
