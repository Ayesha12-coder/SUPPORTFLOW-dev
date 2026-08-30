import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import { api } from '../services/api';
import type { Ticket, NotificationItem } from '../types';
import {
  Bot,
  Sparkles,
  Users,
  LayoutDashboard,
  BarChart3,
  RotateCcw,
  Bell,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  ChevronDown,
  Compass,
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'customer' | 'agent' | 'analytics' | 'tour';
  setActiveTab: (tab: 'customer' | 'agent' | 'analytics' | 'tour') => void;
  pendingTriageCount: number;
  onOpenTour: () => void;
  onRefreshData: () => void;
  onOpenAICopilot?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  pendingTriageCount,
  onOpenTour,
  onRefreshData,
  onOpenAICopilot,
}) => {
  const { currentUser, allUsers, switchUser } = useAuth();
  const [socketConnected, setSocketConnected] = useState<boolean>(true);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    socket.on('ticket:created', (ticket: Ticket) => {
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          title: 'New Ticket Submitted',
          message: `${ticket.id}: "${ticket.subject}" by ${ticket.customerName}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          ticketId: ticket.id,
          read: false,
          type: 'ticket_created',
        },
        ...prev.slice(0, 9),
      ]);
    });

    socket.on('message:new', ({ ticketId, message }) => {
      if (message.senderId !== currentUser?.id) {
        setNotifications((prev) => [
          {
            id: `notif_${Date.now()}`,
            title: `New Message on ${ticketId}`,
            message: `${message.senderName}: ${message.content.slice(0, 60)}...`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            ticketId,
            read: false,
            type: 'message_received',
          },
          ...prev.slice(0, 9),
        ]);
      }
    });

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('ticket:created');
      socket.off('message:new');
    };
  }, [currentUser]);

  const handleResetDemo = async () => {
    if (confirm('Reset all demo tickets and state to initial hackathon showcase state?')) {
      setIsResetting(true);
      try {
        await api.resetDemo();
        onRefreshData();
      } catch (err) {
        console.error('Reset error:', err);
      } finally {
        setIsResetting(false);
      }
    }
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <header id="app-navbar" className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-extrabold text-lg text-slate-900 tracking-tight">SupportFlow</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <Sparkles className="w-3 h-3 mr-1 text-indigo-600" />
                    AI 2.0
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">AI-Assisted Customer Support Desk</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-slate-200">
              <button
                id="nav-customer-portal"
                onClick={() => setActiveTab('customer')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2 ${
                  activeTab === 'customer'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Customer Portal</span>
              </button>

              <button
                id="nav-agent-workspace"
                onClick={() => setActiveTab('agent')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2 relative ${
                  activeTab === 'agent'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Agent Desk</span>
                {pendingTriageCount > 0 && (
                  <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-amber-500 rounded-full animate-pulse">
                    {pendingTriageCount}
                  </span>
                )}
              </button>

              <button
                id="nav-supervisor-analytics"
                onClick={() => setActiveTab('analytics')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2 ${
                  activeTab === 'analytics'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Analytics & SLA</span>
              </button>
            </nav>
          </div>

          {/* Right Action Area */}
          <div className="flex items-center space-x-3">
            {/* Live Socket Status Pill */}
            <div
              className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                socketConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
              title={socketConnected ? 'Real-time WebSocket active' : 'Connecting to socket...'}
            >
              <span
                className={`w-2 h-2 mr-1.5 rounded-full ${
                  socketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              {socketConnected ? 'Live Socket.IO' : 'Reconnecting'}
            </div>

            {/* AI Assistant Copilot Button */}
            {onOpenAICopilot && (
              <button
                id="btn-navbar-ai-assistant"
                onClick={onOpenAICopilot}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 shadow-2xs transition"
                title="Open SupportFlow AI Assistant"
              >
                <Bot className="w-4 h-4 text-indigo-600" />
                <span className="hidden sm:inline">AI Assistant</span>
              </button>
            )}

            {/* Interactive Hackathon Tour Button */}
            <button
              id="btn-rubric-tour"
              onClick={onOpenTour}
              className="hidden lg:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 shadow-sm transition"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Interactive Demo Tour</span>
            </button>

            {/* Reset Demo Button */}
            <button
              id="btn-reset-demo"
              onClick={handleResetDemo}
              disabled={isResetting}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
              title="Reset Demo Tickets"
            >
              <RotateCcw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                id="btn-notifications"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications) {
                    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                  }
                }}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-600 rounded-full ring-2 ring-white" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">Live Activity Feed</span>
                    <span className="text-xs text-slate-500">{notifications.length} events</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-500">
                        No recent real-time notifications
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div key={notif.id} className="p-3 hover:bg-slate-50 transition">
                          <div className="flex items-start justify-between">
                            <span className="text-xs font-semibold text-slate-900">{notif.title}</span>
                            <span className="text-[10px] text-slate-400">{notif.timestamp}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{notif.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Active User / Role Switcher Menu */}
            <div className="relative">
              <button
                id="btn-user-switch-menu"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-full hover:bg-slate-100 border border-slate-200 transition"
              >
                <img
                  src={currentUser?.avatar}
                  alt={currentUser?.name}
                  className="w-7 h-7 rounded-full object-cover ring-2 ring-indigo-100"
                />
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-semibold text-slate-900 flex items-center space-x-1">
                    <span>{currentUser?.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 capitalize flex items-center space-x-1">
                    <span>{currentUser?.role}</span>
                    {currentUser?.role === 'agent' && (
                      <ShieldCheck className="w-3 h-3 text-indigo-600 inline" />
                    )}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showUserMenu && (
                <div
                  className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50"
                  onClick={() => setShowUserMenu(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Switch Demo Role / User
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Instantly test role-based access & permissions
                    </p>
                  </div>
                  <div className="space-y-1">
                    {allUsers.map((user) => {
                      const isSelected = user.id === currentUser?.id;
                      return (
                        <button
                          key={user.id}
                          id={`switch-user-${user.id}`}
                          onClick={() => {
                            switchUser(user.id);
                            if (user.role === 'customer') {
                              setActiveTab('customer');
                            } else if (user.role === 'agent') {
                              setActiveTab('agent');
                            } else if (user.role === 'admin') {
                              setActiveTab('analytics');
                            }
                          }}
                          className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition ${
                            isSelected
                              ? 'bg-indigo-50 text-indigo-900 font-medium'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <img
                              src={user.avatar}
                              alt={user.name}
                              className="w-7 h-7 rounded-full object-cover"
                            />
                            <div>
                              <div className="text-xs font-semibold">{user.name}</div>
                              <div className="text-[10px] text-slate-400 capitalize">
                                {user.role} {user.department ? `• ${user.department}` : ''}
                              </div>
                            </div>
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
