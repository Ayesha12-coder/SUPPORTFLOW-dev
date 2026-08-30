import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Ticket, TicketCategory, TicketPriority, TicketStatus } from '../types';
import { TicketDetailView } from './TicketDetailView';
import {
  Sparkles,
  Inbox,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UserCheck,
  Flame,
  Bot,
  Tag,
  ArrowUpDown,
  Check,
  ChevronRight,
  Shield,
  Layers,
} from 'lucide-react';

interface AgentDashboardProps {
  tickets: Ticket[];
  onTicketUpdated: (ticket: Ticket) => void;
  onOpenTriageModal: (ticket: Ticket) => void;
}

type TabFilter = 'all' | 'pending_triage' | 'assigned_me' | 'unassigned' | 'resolved';

export const AgentDashboard: React.FC<AgentDashboardProps> = ({
  tickets,
  onTicketUpdated,
  onOpenTriageModal,
}) => {
  const { currentUser } = useAuth();
  const [activeTabFilter, setActiveTabFilter] = useState<TabFilter>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets.length > 0 ? tickets[0].id : null
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Filter calculations
  const pendingTriageTickets = tickets.filter((t) => t.aiTriage.status === 'pending_review');
  const assignedToMeTickets = tickets.filter((t) => t.assignedAgentId === currentUser?.id);
  const unassignedTickets = tickets.filter((t) => !t.assignedAgentId && t.status !== 'Resolved');
  const resolvedTickets = tickets.filter((t) => t.status === 'Resolved');
  const urgentCount = tickets.filter((t) => (t.priority === 'Urgent' || t.priority === 'High') && t.status !== 'Resolved').length;

  const filteredTickets = tickets.filter((t) => {
    // Tab filter
    if (activeTabFilter === 'pending_triage' && t.aiTriage.status !== 'pending_review') return false;
    if (activeTabFilter === 'assigned_me' && t.assignedAgentId !== currentUser?.id) return false;
    if (activeTabFilter === 'unassigned' && (t.assignedAgentId || t.status === 'Resolved')) return false;
    if (activeTabFilter === 'resolved' && t.status !== 'Resolved') return false;

    // Category filter
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;

    // Priority filter
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || filteredTickets[0] || null;

  // Quick Claim Ticket
  const handleQuickClaim = async (ticket: Ticket, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    setIsAssigning(true);
    try {
      const updated = await api.assignAgent(ticket.id, currentUser.id);
      onTicketUpdated(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to claim ticket');
    } finally {
      setIsAssigning(false);
    }
  };

  const getPriorityBadgeClass = (p: TicketPriority) => {
    switch (p) {
      case 'Urgent':
        return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-100';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-100';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-100';
      case 'Low':
        return 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-100';
    }
  };

  return (
    <div id="agent-dashboard-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Active Queue</span>
            <Inbox className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {tickets.filter((t) => t.status !== 'Resolved').length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Open tickets in SupportFlow</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Awaiting AI Triage Review</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">
            {pendingTriageTickets.length}
          </div>
          <p className="text-[11px] text-amber-600/80 mt-1">Require Human-in-the-Loop review</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>High / Urgent Priority</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600">{urgentCount}</div>
          <p className="text-[11px] text-rose-600/80 mt-1">Requiring immediate SLA attention</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Resolved Tickets</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">{resolvedTickets.length}</div>
          <p className="text-[11px] text-emerald-600/80 mt-1">Successfully resolved</p>
        </div>
      </div>

      {/* Main Workspace: Left Queue + Right Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Filterable Queue */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            {/* Filter Tabs */}
            <div className="flex items-center space-x-1 overflow-x-auto pb-1 border-b border-slate-100">
              <button
                id="filter-tab-all"
                onClick={() => setActiveTabFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTabFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                All ({tickets.length})
              </button>
              <button
                id="filter-tab-pending-triage"
                onClick={() => setActiveTabFilter('pending_triage')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center space-x-1 ${
                  activeTabFilter === 'pending_triage'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-amber-800 bg-amber-50 hover:bg-amber-100'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>AI Review ({pendingTriageTickets.length})</span>
              </button>
              <button
                id="filter-tab-assigned-me"
                onClick={() => setActiveTabFilter('assigned_me')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTabFilter === 'assigned_me'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                My Tickets ({assignedToMeTickets.length})
              </button>
              <button
                id="filter-tab-unassigned"
                onClick={() => setActiveTabFilter('unassigned')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTabFilter === 'unassigned'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Unassigned ({unassignedTickets.length})
              </button>
            </div>

            {/* Search & Select Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search subject, customer, ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-hidden"
                >
                  <option value="all">All Categories</option>
                  <option value="Billing">Billing</option>
                  <option value="Technical">Technical</option>
                  <option value="Account">Account</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="General">General</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-hidden"
                >
                  <option value="all">All Priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Ticket Cards List */}
            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredTickets.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No tickets match the selected filters.
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isSelected = selectedTicket?.id === t.id;
                  const needsReview = t.aiTriage.status === 'pending_review';

                  return (
                    <div
                      key={t.id}
                      id={`agent-ticket-row-${t.id}`}
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer relative ${
                        isSelected
                          ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-200'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {/* Top row: ID, Status, AI triage flag */}
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-xs text-slate-800">{t.id}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadgeClass(
                              t.priority
                            )}`}
                          >
                            {t.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                            {t.category}
                          </span>
                        </div>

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

                      {/* Subject */}
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1 mb-1">
                        {t.subject}
                      </h4>

                      {/* AI Summary snippet */}
                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 mb-2 flex items-start space-x-1.5">
                        <Bot className="w-3.5 h-3.5 text-indigo-600 mt-0.5 shrink-0" />
                        <span className="line-clamp-2">
                          <strong className="text-slate-700">AI Summary:</strong> {t.aiTriage.summary}
                        </span>
                      </div>

                      {/* Footer Info & Quick Actions */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <div>
                          <span>Customer: <strong className="text-slate-700">{t.customerName}</strong></span>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          {needsReview ? (
                            <button
                              id={`btn-review-${t.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenTriageModal(t);
                              }}
                              className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-500 text-white hover:bg-amber-600 transition flex items-center space-x-1 shadow-2xs"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Review Triage</span>
                            </button>
                          ) : !t.assignedAgentId && t.status !== 'Resolved' ? (
                            <button
                              id={`btn-claim-${t.id}`}
                              onClick={(e) => handleQuickClaim(t, e)}
                              disabled={isAssigning}
                              className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition flex items-center space-x-1 shadow-2xs"
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>Claim</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {t.assignedAgentName ? `Agent: ${t.assignedAgentName.split(' ')[0]}` : 'Unassigned'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Ticket Workspace */}
        <div className="lg:col-span-7">
          {selectedTicket ? (
            <TicketDetailView
              ticket={selectedTicket}
              onTicketUpdated={onTicketUpdated}
              onOpenTriageModal={onOpenTriageModal}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-3">
              <Inbox className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-800 text-base">Select a ticket from the queue</h3>
              <p className="text-xs max-w-sm mx-auto">
                Review AI triage suggestions, claim tickets, and chat directly with customers in real-time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
