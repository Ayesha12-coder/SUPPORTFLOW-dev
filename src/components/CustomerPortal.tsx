import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Ticket, TicketCategory } from '../types';
import { TicketDetailView } from './TicketDetailView';
import {
  PlusCircle,
  Sparkles,
  LifeBuoy,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Search,
  Bot,
  ChevronRight,
  ShieldCheck,
  Zap,
  ArrowRight,
} from 'lucide-react';

interface CustomerPortalProps {
  tickets: Ticket[];
  onTicketCreated: (ticket: Ticket) => void;
  onTicketUpdated: (ticket: Ticket) => void;
  onOpenTriageModal: (ticket: Ticket) => void;
}

const CATEGORIES: TicketCategory[] = ['Billing', 'Technical', 'Account', 'Feature Request', 'General'];

const SAMPLE_PROMPTS = [
  {
    title: 'Duplicate Payment (Hackathon Example)',
    subject: 'Charged twice for order #ORD-4491',
    description: 'I was charged twice for the same order and need one payment refunded.',
    category: 'Billing' as TicketCategory,
  },
  {
    title: 'SSO Login Loop',
    subject: 'Cannot login via Google SSO',
    description: 'When clicking Sign in with Google, it returns error 403 authorization loop.',
    category: 'Technical' as TicketCategory,
  },
  {
    title: 'Export Team Data',
    subject: 'Need CSV export of workspace usage',
    description: 'How do I download our department usage records for quarterly budgeting?',
    category: 'General' as TicketCategory,
  },
];

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  tickets,
  onTicketCreated,
  onTicketUpdated,
  onOpenTriageModal,
}) => {
  const { currentUser } = useAuth();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets.length > 0 ? tickets[0].id : null
  );
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form State
  const [subject, setSubject] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<TicketCategory | ''>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const myTickets = tickets.filter((t) => t.customerId === currentUser?.id);
  const filteredTickets = myTickets.filter(
    (t) =>
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || myTickets[0] || null;

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setErrorMsg('Please enter both subject and description.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const newTicket = await api.createTicket({
        subject: subject.trim(),
        description: description.trim(),
        category: category ? (category as TicketCategory) : undefined,
      });

      onTicketCreated(newTicket);
      setSelectedTicketId(newTicket.id);
      setShowCreateModal(false);
      setSubject('');
      setDescription('');
      setCategory('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadSamplePrompt = (sample: (typeof SAMPLE_PROMPTS)[0]) => {
    setSubject(sample.subject);
    setDescription(sample.description);
    setCategory(sample.category);
  };

  return (
    <div id="customer-portal-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-900/60 px-2.5 py-0.5 rounded-full border border-indigo-700/50">
              Customer Support Portal
            </span>
            <span className="text-xs text-slate-300">Welcome, {currentUser?.name}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            How can we assist you today?
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Submit a support ticket and our Gemini-powered AI triage will immediately analyze the urgency, category, and route it to our dedicated support agents.
          </p>
        </div>

        <button
          id="btn-create-new-ticket"
          onClick={() => setShowCreateModal(true)}
          className="px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-900/40 transition flex items-center space-x-2 shrink-0"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Create New Ticket</span>
        </button>
      </div>

      {/* Main Grid: Ticket List + Active Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: My Tickets List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                <LifeBuoy className="w-4 h-4 text-indigo-600" />
                <span>My Tickets ({myTickets.length})</span>
              </h2>
              <button
                onClick={() => setShowCreateModal(true)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                + New
              </button>
            </div>

            {/* Search filter */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search tickets by ID or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Tickets Scroll List */}
            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredTickets.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No tickets found. Click "Create New Ticket" to open your first ticket!
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isSelected = selectedTicket?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      id={`ticket-card-${t.id}`}
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        isSelected
                          ? 'bg-indigo-50/80 border-indigo-300 shadow-xs ring-1 ring-indigo-200'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-mono font-bold text-slate-700">{t.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : t.status === 'In Progress'
                              ? 'bg-amber-100 text-amber-800'
                              : t.status === 'Assigned'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <h3 className="text-xs font-semibold text-slate-900 line-clamp-1 mb-1">
                        {t.subject}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mb-2">
                        {t.description}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-medium text-slate-600">{t.category}</span>
                        <span>{new Date(t.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Selected Ticket Details & Live Chat */}
        <div className="lg:col-span-8">
          {selectedTicket ? (
            <TicketDetailView
              ticket={selectedTicket}
              onTicketUpdated={onTicketUpdated}
              onOpenTriageModal={onOpenTriageModal}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-3">
              <Bot className="w-12 h-12 text-indigo-300 mx-auto" />
              <h3 className="font-bold text-slate-800 text-base">No Ticket Selected</h3>
              <p className="text-xs max-w-sm mx-auto">
                Select a ticket from the left column to view its status and live conversation with support agents.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 px-6 py-5 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Submit Support Request</h3>
                  <p className="text-xs text-indigo-200/80">
                    AI triage will instantly evaluate urgency and route to an agent
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Quick Sample Prompts for Instant Testing */}
            <div className="bg-indigo-50/50 px-6 py-3 border-b border-indigo-100">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 flex items-center">
                  <Zap className="w-3 h-3 mr-1 text-amber-500" />
                  Quick Hackathon Demo Scenarios:
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => loadSamplePrompt(sample)}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition shadow-2xs"
                  >
                    {sample.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateTicket} className="p-6 space-y-4">
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ticket Subject <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-ticket-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Charged twice for the same order and need one payment refunded"
                  className="w-full text-xs rounded-xl p-3 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Issue Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="input-ticket-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide complete details about what happened..."
                  rows={4}
                  className="w-full text-xs rounded-xl p-3 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category (Optional - AI will automatically detect if left blank)
                </label>
                <select
                  id="select-ticket-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TicketCategory)}
                  className="w-full text-xs rounded-xl p-3 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white"
                >
                  <option value="">-- Let Gemini AI automatically categorize --</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 flex items-start space-x-2">
                <Bot className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <span>
                  <strong>Automated Workflow:</strong> Upon submission, Gemini AI generates structured categorization, urgency priority, and executive summary for human agent review.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-ticket"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>{isSubmitting ? 'AI Triaging & Submitting...' : 'Submit & AI Triage'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
