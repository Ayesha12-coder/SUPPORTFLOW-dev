import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, UserRole } from '../types';
import { api, setAuthToken, getAuthToken } from '../services/api';
import { joinUserRoom, joinAgentsRoom } from '../services/socket';

interface AuthContextType {
  currentUser: User | null;
  allUsers: User[];
  isLoading: boolean;
  switchUser: (userId: string) => Promise<void>;
  loginCustom: (name: string, email: string, role: UserRole) => Promise<void>;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    try {
      const usersList = await api.getUsers();
      setAllUsers(usersList);

      const savedToken = getAuthToken();
      let user = usersList.find((u) => u.id === savedToken);
      if (!user && usersList.length > 0) {
        user = usersList[0];
        setAuthToken(user.id);
      }

      if (user) {
        setCurrentUser(user);
        joinUserRoom(user.id);
        if (user.role === 'agent' || user.role === 'admin') {
          joinAgentsRoom();
        }
      }
    } catch (err) {
      console.error('Failed to load initial auth data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const switchUser = async (userId: string) => {
    setIsLoading(true);
    try {
      const res = await api.login({ userId });
      setCurrentUser(res.user);
      setAuthToken(res.token);
      joinUserRoom(res.user.id);
      if (res.user.role === 'agent' || res.user.role === 'admin') {
        joinAgentsRoom();
      }
    } catch (err) {
      console.error('Failed to switch user:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loginCustom = async (name: string, email: string, role: UserRole) => {
    setIsLoading(true);
    try {
      const res = await api.login({ name, email, role });
      setCurrentUser(res.user);
      setAuthToken(res.token);
      const updatedList = await api.getUsers();
      setAllUsers(updatedList);
      joinUserRoom(res.user.id);
      if (res.user.role === 'agent' || res.user.role === 'admin') {
        joinAgentsRoom();
      }
    } catch (err) {
      console.error('Failed to custom login:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUsers = async () => {
    try {
      const list = await api.getUsers();
      setAllUsers(list);
    } catch (e) {
      console.error('Failed to refresh users:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        allUsers,
        isLoading,
        switchUser,
        loginCustom,
        refreshUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
