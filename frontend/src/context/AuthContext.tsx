import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

interface User {
  id: string;
  email: string;
  full_name: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: str) => Promise<void>;
  register: (email: string, password: str, fullName: str) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('docutrust_token');
      const storedUser = localStorage.getItem('docutrust_user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        
        try {
          // Verify token against /me endpoint
          const res = await api.get('/api/auth/me');
          setUser(res.data);
          localStorage.setItem('docutrust_user', JSON.stringify(res.data));
        } catch (error) {
          // Token is invalid or expired
          console.error("Auth validation failed, logging out", error);
          logout();
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: str) => {
    setIsLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { access_token, user: userInfo } = res.data;
      
      localStorage.setItem('docutrust_token', access_token);
      localStorage.setItem('docutrust_user', JSON.stringify(userInfo));
      
      setToken(access_token);
      setUser(userInfo);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: str, fullName: str) => {
    setIsLoading(true);
    try {
      await api.post('/api/auth/register', {
        email,
        password,
        full_name: fullName
      });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('docutrust_token');
    localStorage.removeItem('docutrust_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUserInfo: User) => {
    setUser(updatedUserInfo);
    localStorage.setItem('docutrust_user', JSON.stringify(updatedUserInfo));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
        register,
        logout,
        updateUser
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
