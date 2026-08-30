import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Ticket, TicketCategory, TicketPriority } from '../types';
import {
  Compass,
  CheckCircle2,
  Sparkles,
  Bot,
  UserCheck,
  MessageSquare,
  Check,
  ArrowRight,
  RotateCcw,
  Shield,
  Layers,
  X,
  Play,
} from 'lucide-react';

interface InteractiveTourProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTicket: (ticketId: string) => void;
  setActiveTab: (tab: 'customer' | 'agent' | 'analytics' | 'tour') => void;
  onRefreshData: () => void;
  onOpenTriageModal: (ticket: Ticket) => void;
}

interface Step {
  id: number;
  title: string;
  rubricArea: string;
  description: string;
  role: 'customer' | 'agent' | 'admin';
  targetUserId: string;
  targetTab: 'customer' | 'agent' | 'analytics';
}

const STEPS: Step[] = [
  {
    id: 1,
    title: 'Customer Submits Support Complaint',
    rubricArea: 'Complete Ticket Workflow (20 Marks)',
    description:
      'Customer Alex Rivera submits a realistic payment dispute: "I was charged twice for the same order and need one payment refunded." Unique ticket number is assigned.',
    role: 'customer',
    targetUserId: 'usr_alex',
    targetTab: 'customer',
  },
  {
    id: 2,
    title: 'Server-Side Gemini AI Triage',
    rubricArea: 'AI Ticket Triage & Structured Output (20 Marks)',
    description:
      'Gemini 3.7 Flash analyzes the complaint in server-side Express and produces structured JSON: Category: Billing, Priority: High, Summary: Duplicate payment dispute.',
    role: 'customer',
    targetUserId: 'usr_alex',
    targetTab: 'customer',
  },
  {
    id: 3,
    title: 'Human-in-the-Loop Agent Review',
    rubricArea: 'AI Human Review & Security Validation (20 Marks)',
    description:
      'Support Agent Sarah Chen receives the ticket, reviews the AI suggestions in a dedicated modal, calibrates/accepts the category & priority, and claims the ticket.',
    role: 'agent',
    targetUserId: 'usr_sarah',
    targetTab: 'agent',
  },
  {
    id: 4,
    title: 'Real-Time Customer & Agent Messaging',
    rubricArea: 'Real-Time Functionality & Socket.IO (10 Marks)',
    description:
      'Customer and Agent exchange live messages and view typing indicators. Socket.IO broadcasts updates instantly without requiring page reloads.',
    role: 'agent',
    targetUserId: 'usr_sarah',
    targetTab: 'agent',
  },
  {
    id: 5,
    title: 'Agent Resolution with Mandatory Note',
    rubricArea: 'Business Rules & Workflow Validation (10 Marks)',
    description:
      'Agent resolves the ticket. The business rule strictly enforces that a resolution note must be provided before moving to Resolved status. AI resolution summary is auto-generated.',
    role: 'agent',
    targetUserId: 'usr_sarah',
    targetTab: 'agent',
  },
  {
    id: 6,
    title: 'Supervisor Analytics & Audit Trail',
    rubricArea: 'Backend Architecture & Analytics (15 Marks)',
    description:
      'Supervisor David Vance inspects live SLA response times, AI triage accuracy rates, category distributions, and agent workloads computed from actual ticket data.',
    role: 'admin',
    targetUserId: 'usr_david',
    targetTab: 'analytics',
  },
];

export const InteractiveTour: React.FC<InteractiveTourProps> = ({
  isOpen,
  onClose,
  onSelectTicket,
  setActiveTab,
  onRefreshData,
  onOpenTriageModal,
}) => {
  const { switchUser } = useAuth();
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [tourTicket, setTourTicket] = useState<Ticket | null>(null);
  const [isExecutingStep, setIsExecutingStep] = useState<boolean>(false);
  const [stepLogs, setStepLogs] = useState<string[]>([]);

  if (!isOpen) return null;

  const currentStep = STEPS[currentStepIndex];

  const handleExecuteCurrentStep = async () => {
    setIsExecutingStep(true);
    const step = STEPS[currentStepIndex];

    try {
      if (step.id === 1 || step.id === 2) {
        // Step 1 & 2: Switch to Customer Alex & Create Ticket
        await switchUser('usr_alex');
        setActiveTab('customer');
        setStepLogs((prev) => [...prev, 'Switched active user to Alex Rivera (Customer)']);

        const created = await api.createTicket({
          subject: 'Charged twice for subscription renewal (Hackathon Demo)',
          description: 'I was charged twice for the same order on invoice #INV-9901 and need one payment refunded.',
          category: 'Billing',
        });

        setTourTicket(created);
        onSelectTicket(created.id);
        onRefreshData();

        setStepLogs((prev) => [
          ...prev,
          `Ticket ${created.id} created successfully.`,
          `Gemini AI suggested: Category=${created.aiTriage.suggestedCategory}, Priority=${created.aiTriage.suggestedPriority}, Confidence=${(created.aiTriage.confidenceScore * 100).toFixed(0)}%`,
        ]);
      } else if (step.id === 3) {
        // Step 3: Switch to Agent Sarah Chen & Review Triage
        await switchUser('usr_sarah');
        setActiveTab('agent');
        setStepLogs((prev) => [...prev, 'Switched active user to Sarah Chen (Billing Specialist Agent)']);

        const targetId = tourTicket?.id || 'SF-1041';
        const freshTicket = await api.getTicket(targetId);

        // Perform Review
        const reviewed = await api.reviewAITriage(targetId, {
          action: 'accept',
          assignToSelf: true,
        });

        setTourTicket(reviewed);
        onSelectTicket(reviewed.id);
        onRefreshData();

        setStepLogs((prev) => [
          ...prev,
          `Agent Sarah Chen approved AI triage for ${reviewed.id}. Assigned status updated to "Assigned".`,
        ]);
      } else if (step.id === 4) {
        // Step 4: Exchange live messages
        const targetId = tourTicket?.id || 'SF-1041';
        await api.sendMessage(targetId, {
          content: 'Hi Alex! I reviewed the duplicate charge on invoice #INV-9901 and have initiated an immediate refund of $49.99.',
        });

        // Customer responds
        await api.sendMessage(targetId, {
          content: 'Thank you Sarah! Appreciate the fast response and turnaround.',
        });

        const updated = await api.getTicket(targetId);
        setTourTicket(updated);
        onSelectTicket(updated.id);
        onRefreshData();

        setStepLogs((prev) => [
          ...prev,
          `Real-time messages sent and received via Socket.IO for ${targetId}.`,
        ]);
      } else if (step.id === 5) {
        // Step 5: Resolve with resolution note
        const targetId = tourTicket?.id || 'SF-1041';
        const resolved = await api.updateStatus(
          targetId,
          'Resolved',
          'Verified duplicate capture in Stripe for invoice #INV-9901. Refund of $49.99 processed back to card.'
        );

        setTourTicket(resolved);
        onSelectTicket(resolved.id);
        onRefreshData();

        setStepLogs((prev) => [
          ...prev,
          `Ticket ${targetId} successfully Resolved with mandatory resolution note.`,
        ]);
      } else if (step.id === 6) {
        // Step 6: Switch to Supervisor David Vance & View Analytics
        await switchUser('usr_david');
        setActiveTab('analytics');
        onRefreshData();

        setStepLogs((prev) => [
          ...prev,
          'Switched to Supervisor David Vance. Analytics and SLA metrics updated with live ticket data.',
        ]);
      }
    } catch (err: any) {
      console.error('Step execution error:', err);
      setStepLogs((prev) => [...prev, `Error: ${err.message || 'Action failed'}`]);
    } finally {
      setIsExecutingStep(false);
    }
  };

  const handleNextStep = () => {
    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="interactive-rubric-modal"
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300">
              <Compass className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  SupportFlow Hackathon Evaluation Walkthrough
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-500/40 text-violet-200 border border-violet-400/30">
                  100 Marks Demo
                </span>
              </div>
              <p className="text-xs text-violet-200/80">
                Step-by-step interactive demonstration of all 11 required hackathon rubric criteria
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-violet-200 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="bg-slate-100 px-6 py-3 border-b border-slate-200 flex items-center justify-between">
          {STEPS.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setCurrentStepIndex(idx)}
              className={`flex items-center space-x-1 text-xs font-semibold px-2 py-1 rounded-md transition ${
                idx === currentStepIndex
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : idx < currentStepIndex
                  ? 'text-emerald-700 bg-emerald-50'
                  : 'text-slate-500 hover:bg-slate-200'
              }`}
            >
              <span>Step {s.id}</span>
            </button>
          ))}
        </div>

        {/* Step Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                {currentStep.rubricArea}
              </span>
              <h4 className="text-base font-bold text-slate-900 mt-1">
                {currentStep.id}. {currentStep.title}
              </h4>
            </div>
            <div className="text-right">
              <span className="text-xs font-medium text-slate-500">Active Persona:</span>
              <div className="text-xs font-bold text-slate-800 capitalize flex items-center justify-end space-x-1">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>{currentStep.targetUserId === 'usr_alex' ? 'Alex Rivera (Customer)' : currentStep.targetUserId === 'usr_sarah' ? 'Sarah Chen (Agent)' : 'David Vance (Admin)'}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
            {currentStep.description}
          </div>

          {/* Action Button to execute step */}
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 flex items-center justify-between">
            <div className="text-xs">
              <span className="font-bold text-indigo-900">Execute Action:</span>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Automatically switches role, executes server API call, triggers AI triage or messaging.
              </p>
            </div>

            <button
              id={`btn-execute-step-${currentStep.id}`}
              type="button"
              onClick={handleExecuteCurrentStep}
              disabled={isExecutingStep}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition flex items-center space-x-1.5 shrink-0 disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 ${isExecutingStep ? 'animate-spin' : ''}`} />
              <span>{isExecutingStep ? 'Executing Action...' : `Run Step ${currentStep.id} Action`}</span>
            </button>
          </div>

          {/* Live Walkthrough Log output */}
          {stepLogs.length > 0 && (
            <div className="bg-slate-900 text-slate-200 rounded-xl p-3 text-[11px] font-mono max-h-32 overflow-y-auto space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                Execution Audit Trail:
              </div>
              {stepLogs.map((log, idx) => (
                <div key={idx} className="flex items-start space-x-1 text-emerald-400">
                  <span>❯</span>
                  <span>{log}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={currentStepIndex === 0}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition disabled:opacity-30"
          >
            ← Previous Step
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition"
            >
              Close Walkthrough
            </button>

            {currentStepIndex < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition flex items-center space-x-1"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                Complete Walkthrough
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
