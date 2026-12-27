/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { SchemeProvider } from './context/SchemeContext.tsx';
import { EligibilityProvider } from './context/EligibilityContext.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';

// Pages
import { HomePage } from './pages/HomePage.tsx';
import { BrowseSchemesPage } from './pages/BrowseSchemesPage.tsx';
import { ScholarshipsPage } from './pages/ScholarshipsPage.tsx';
import { FarmersSchemesPage } from './pages/FarmersSchemesPage.tsx';
import { GovernmentSchemesPage } from './pages/GovernmentSchemesPage.tsx';
import { WelfareSchemesPage } from './pages/WelfareSchemesPage.tsx';
import { EligibilityCheckerPage } from './pages/EligibilityCheckerPage.tsx';
import { MatchingResultsPage } from './pages/MatchingResultsPage.tsx';
import { UserDashboardPage } from './pages/UserDashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AboutUsPage } from './pages/AboutUsPage.tsx';
import { HowItWorksPage } from './pages/HowItWorksPage.tsx';
import { ContactUsPage } from './pages/ContactUsPage.tsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.tsx';
import { TermsPage } from './pages/TermsPage.tsx';
import { CompareSchemesPage } from './pages/CompareSchemesPage.tsx';
import { DeadlineTrackerPage } from './pages/DeadlineTrackerPage.tsx';
import { FeedbackPage } from './pages/FeedbackPage.tsx';
import { AIAssistantWidget } from './components/assistant/AIAssistantWidget.tsx';
import { CompareTray } from './components/compare/CompareTray.tsx';
import { ToastContainer } from './components/layout/ToastContainer.tsx';
import { ErrorBoundary } from './components/layout/ErrorBoundary.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SchemeProvider>
          <EligibilityProvider>
            <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-900 selection:text-white">
              <Navbar />
              <ToastContainer />
              <main className="flex-1">
                <ErrorBoundary>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/schemes" element={<BrowseSchemesPage />} />
                    <Route path="/schemes/:schemeId" element={<BrowseSchemesPage />} />
                    <Route path="/scholarships" element={<ScholarshipsPage />} />
                    <Route path="/farmers" element={<FarmersSchemesPage />} />
                    <Route path="/government-schemes" element={<GovernmentSchemesPage />} />
                    <Route path="/welfare-schemes" element={<WelfareSchemesPage />} />
                    <Route path="/checker" element={<EligibilityCheckerPage />} />
                    <Route path="/results" element={<MatchingResultsPage />} />
                    <Route path="/compare" element={<CompareSchemesPage />} />
                    <Route path="/deadlines" element={<DeadlineTrackerPage />} />
                    <Route path="/dashboard" element={<UserDashboardPage />} />
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/about" element={<AboutUsPage />} />
                    <Route path="/how-it-works" element={<HowItWorksPage />} />
                    <Route path="/contact" element={<ContactUsPage />} />
                    <Route path="/feedback" element={<FeedbackPage />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </ErrorBoundary>
              </main>
              <CompareTray />
              <AIAssistantWidget />
              <Footer />
            </div>
          </EligibilityProvider>
        </SchemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
