/**
 * SchemeConnect India - Feedback Page
 * Standalone route accessible from the website footer and scheme "Report wrong info" links.
 */

import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FeedbackPanel, FeedbackType } from '../components/feedback/FeedbackPanel.tsx';

export const FeedbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const schemeParam = searchParams.get('scheme') || '';
  const typeParam = (searchParams.get('type') as FeedbackType | null) || undefined;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 font-bold text-blue-900 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Student Dashboard</span>
        </Link>
        <span className="text-slate-500">Help us keep SchemeConnect accurate</span>
      </div>

      <FeedbackPanel initialType={typeParam} initialSchemeName={schemeParam} />
    </div>
  );
};
