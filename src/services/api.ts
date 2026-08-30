import type { Ticket, User, DashboardStats, TicketCategory, TicketPriority, TicketStatus, TicketMessage } from '../types';

let currentToken: string = localStorage.getItem('supportflow_token') || 'usr_alex';

export function setAuthToken(token: string) {
  currentToken = token;
  localStorage.setItem('supportflow_token', token);
}

export function getAuthToken(): string {
  return currentToken;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (currentToken) {
    headers.set('Authorization', `Bearer ${currentToken}`);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMsg = 'An unexpected server error occurred';
    try {
      const errData = await response.json();
      errorMsg = errData.error || errorMsg;
    } catch {
      errorMsg = `Server error: ${response.status} ${response.statusText}`;
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Auth
  async login(payload: { userId?: string; email?: string; name?: string; role?: string }): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async getUsers(): Promise<User[]> {
    return request<User[]>('/api/auth/users');
  },

  async getMe(): Promise<User> {
    return request<User>('/api/auth/me');
  },

  // Tickets
  async getTickets(): Promise<Ticket[]> {
    return request<Ticket[]>('/api/tickets');
  },

  async getTicket(id: string): Promise<Ticket> {
    return request<Ticket>(`/api/tickets/${id}`);
  },

  async createTicket(data: { subject: string; description: string; category?: TicketCategory }): Promise<Ticket> {
    return request<Ticket>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewAITriage(
    ticketId: string,
    data: {
      action: 'accept' | 'edit';
      finalCategory?: TicketCategory;
      finalPriority?: TicketPriority;
      finalSummary?: string;
      assignToSelf?: boolean;
    }
  ): Promise<Ticket> {
    return request<Ticket>(`/api/tickets/${ticketId}/triage/review`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async sendMessage(ticketId: string, data: { content: string; isInternalNote?: boolean }): Promise<{ id: string }> {
    return request<{ id: string }>(`/api/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateStatus(ticketId: string, status: TicketStatus, resolutionNote?: string): Promise<Ticket> {
    return request<Ticket>(`/api/tickets/${ticketId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNote }),
    });
  },

  async assignAgent(ticketId: string, agentId: string): Promise<Ticket> {
    return request<Ticket>(`/api/tickets/${ticketId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ agentId }),
    });
  },

  async reopenTicket(ticketId: string, reason?: string): Promise<Ticket> {
    return request<Ticket>(`/api/tickets/${ticketId}/reopen`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  // AI Helpers
  async askAIAssistantReply(
    ticketId: string,
    data?: { prompt?: string; tone?: string }
  ): Promise<{ message: TicketMessage; reply: string }> {
    return request<{ message: TicketMessage; reply: string }>(`/api/tickets/${ticketId}/ai/assistant-reply`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  },

  async askAICopilotChat(message: string, ticketId?: string): Promise<{ reply: string }> {
    return request<{ reply: string }>('/api/ai/assistant-chat', {
      method: 'POST',
      body: JSON.stringify({ message, ticketId }),
    });
  },

  async generateAIDraft(ticketId: string, tone?: string, customInstructions?: string): Promise<{ draft: string }> {
    return request<{ draft: string }>(`/api/tickets/${ticketId}/ai/draft-response`, {
      method: 'POST',
      body: JSON.stringify({ tone, customInstructions }),
    });
  },

  async generateResolutionSummary(ticketId: string): Promise<{ summary: string }> {
    return request<{ summary: string }>(`/api/tickets/${ticketId}/ai/resolution-summary`, {
      method: 'POST',
    });
  },

  // Analytics
  async getAnalytics(): Promise<DashboardStats> {
    return request<DashboardStats>('/api/analytics');
  },

  // Demo Reset
  async resetDemo(): Promise<{ status: string; message: string }> {
    return request<{ status: string; message: string }>('/api/demo/reset', {
      method: 'POST',
    });
  },
};
