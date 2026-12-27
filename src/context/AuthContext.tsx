/**
 * SchemeConnect India - Citizen Profile Context (Open Public Access)
 * Provides a persistent local visitor profile for eligibility matching, dashboard,
 * and saved preferences without requiring login or registration.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, UserProfile } from '../types/index.ts';

interface AuthContextType {
  user: User;
  role: UserRole;
  switchRole: (newRole: UserRole) => void;
  updateProfile: (updatedProfile: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_VISITOR_USER: User = {
  id: 'usr_student_rahul',
  email: 'citizen@schemeconnect.in',
  fullName: 'Citizen Visitor',
  role: 'citizen',
  state: 'Karnataka',
  createdAt: '2026-09-01T10:00:00Z',
  profile: {
    fullName: 'Citizen Visitor',
    email: 'citizen@schemeconnect.in',
    gender: 'Male',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    residenceArea: 'Urban',
    category: 'OBC',
    annualFamilyIncome: 200000,
    bplCardHolder: false,
    isMinority: false,
    isPersonWithDisability: false,
    educationLevel: 'Undergraduate (UG)',
    currentCourse: 'B.Com / B.Sc / B.Tech',
    previousExamPercentage: 75,
    yearOfStudy: '2nd Year',
    occupation: 'Student',
    employmentStatus: 'Student',
    isFarmer: false,
    hasBankAccount: true,
    consentGiven: true,
    updatedAt: new Date().toISOString(),
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_visitor_profile');
      return stored ? { ...DEFAULT_VISITOR_USER, ...JSON.parse(stored) } : DEFAULT_VISITOR_USER;
    } catch {
      return DEFAULT_VISITOR_USER;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('schemeconnect_visitor_profile', JSON.stringify(user));
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  const switchRole = (newRole: UserRole) => {
    setUser((prev) => ({
      ...prev,
      role: newRole,
    }));
  };

  const updateProfile = (updatedProfile: Partial<UserProfile>) => {
    setUser((prev) => {
      const current = prev.profile || DEFAULT_VISITOR_USER.profile!;
      const merged: UserProfile = {
        ...current,
        ...updatedProfile,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        fullName: merged.fullName || prev.fullName,
        state: merged.state || prev.state,
        phone: merged.phone || prev.phone,
        profile: merged,
      };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user.role,
        switchRole,
        updateProfile,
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
