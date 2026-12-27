/**
 * SchemeConnect India - Admin & Super Admin Management Console
 * Scheme CRUD with rules configurator, user management, audit logging, analytics, and CSV export.
 */

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
  Edit,
  Download,
  RotateCcw,
  Users,
  Building2,
  Calendar,
  Sparkles,
  Layers,
  History,
  Eye,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { Scheme, SchemeCategory, SchemeLevel, UserRole } from '../types/index.ts';
import { SCHEME_CATEGORIES_LIST, INDIAN_STATES } from '../data/schemes.ts';

export const AdminDashboardPage: React.FC = () => {
  const { user, role, switchRole } = useAuth();
  const {
    schemes,
    addScheme,
    updateScheme,
    verifySchemeNow,
    deleteScheme,
    toggleSchemeStatus,
    resetSchemesToDefault,
    auditLogs,
  } = useSchemes();

  const [activeTab, setActiveTab] = useState<'analytics' | 'schemes' | 'users' | 'logs'>('schemes');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingScheme, setEditingScheme] = useState<Scheme | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const isAdmin = role === 'admin' || role === 'superadmin';

  const createDefaultSchemeFormData = () => ({
    name: '',
    shortName: '',
    slug: '',
    category: 'Education & Scholarships' as SchemeCategory,
    level: 'Central' as SchemeLevel,
    state: 'All India',
    implementingMinistry: '',
    targetBeneficiaries: 'Students, Low-income families',
    description: '',
    objective: '',
    benefits: '',
    benefitType: 'Scholarship / Fellowship' as any,
    financialAssistanceAmount: '',
    officialUrl: 'https://scholarships.gov.in',
    portalName: 'National Scholarship Portal',
    sourceOfInformation: 'Govt of India Gazette',
    applicationStartDate: new Date().toISOString().split('T')[0],
    applicationClosingDate: '2026-12-31',
    // Rules
    minAge: '16',
    maxAge: '30',
    maxFamilyIncome: '250000',
    allowedCategories: 'SC, ST, OBC',
    educationLevels: 'Undergraduate (UG), Postgraduate (PG)',
    occupations: 'Student',
    requiredDocuments: 'Aadhaar, Caste Certificate, Income Certificate, Bonafide Marksheet',
    applicationProcedure: 'Register on portal -> Submit documents -> College verification -> DBT sanction',
  });

  // Form state for Add/Edit scheme
  const [formData, setFormData] = useState(createDefaultSchemeFormData);

  useEffect(() => {
    if (!showAddModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddModal]);

  // Filter schemes in admin table
  const filteredSchemes = schemes.filter((s) => {
    if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.implementingMinistry.toLowerCase().includes(q) ||
        s.level.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Analytics Metrics
  const totalSchemes = schemes.length;
  const publishedSchemes = schemes.filter((s) => s.status === 'published').length;
  const scholarshipsCount = schemes.filter((s) => s.category === 'Education & Scholarships').length;
  const welfareSchemesCount = totalSchemes - scholarshipsCount;

  // Handle Add or Edit Submit
  const handleSaveScheme = (e: React.FormEvent) => {
    e.preventDefault();

    const beneficiariesArray = formData.targetBeneficiaries.split(',').map((b) => b.trim()).filter(Boolean);
    const docsArray = formData.requiredDocuments.split(',').map((d) => d.trim()).filter(Boolean);
    const procArray = formData.applicationProcedure.split('->').map((p) => p.trim()).filter(Boolean);
    const categoriesParsed = formData.allowedCategories.split(',').map((c) => c.trim()).filter(Boolean);
    const eduParsed = formData.educationLevels.split(',').map((item) => item.trim()).filter(Boolean);
    const occParsed = formData.occupations.split(',').map((o) => o.trim()).filter(Boolean);

    const parsedMinAge = formData.minAge.trim() !== '' && !Number.isNaN(Number(formData.minAge)) ? Number(formData.minAge) : undefined;
    const parsedMaxAge = formData.maxAge.trim() !== '' && !Number.isNaN(Number(formData.maxAge)) ? Number(formData.maxAge) : undefined;
    const parsedMaxIncome =
      formData.maxFamilyIncome.trim() !== '' && Number(formData.maxFamilyIncome) > 0
        ? Number(formData.maxFamilyIncome)
        : undefined;

    if (editingScheme) {
      updateScheme(editingScheme.id, {
        name: formData.name,
        shortName: formData.shortName,
        category: formData.category,
        level: formData.level,
        state: formData.level === 'Central' ? 'All India' : formData.state,
        implementingMinistry: formData.implementingMinistry,
        targetBeneficiaries: beneficiariesArray,
        description: formData.description,
        objective: formData.objective,
        benefits: formData.benefits,
        benefitType: formData.benefitType,
        financialAssistanceAmount: formData.financialAssistanceAmount,
        officialUrl: formData.officialUrl,
        portalName: formData.portalName,
        sourceOfInformation: formData.sourceOfInformation,
        applicationStartDate: formData.applicationStartDate,
        applicationClosingDate: formData.applicationClosingDate,
        verificationStatus: 'verified',
        lastVerifiedDate: new Date().toISOString().split('T')[0],
        eligibilityRules: {
          ...editingScheme.eligibilityRules,
          minAge: parsedMinAge,
          maxAge: parsedMaxAge,
          maxFamilyIncome: parsedMaxIncome,
          allowedCategories: categoriesParsed.length > 0 ? (categoriesParsed as any) : undefined,
          educationLevels: eduParsed.length > 0 ? (eduParsed as any) : undefined,
          occupations: occParsed.length > 0 ? (occParsed as any) : undefined,
          states: formData.level === 'Central' ? ['All India'] : [formData.state],
        },
        requiredDocuments: docsArray,
        applicationProcedure: procArray,
      });
      setEditingScheme(null);
    } else {
      addScheme({
        name: formData.name,
        shortName: formData.shortName || formData.name.substring(0, 20),
        slug: formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: formData.category,
        level: formData.level,
        state: formData.level === 'Central' ? 'All India' : formData.state,
        implementingMinistry: formData.implementingMinistry,
        targetBeneficiaries: beneficiariesArray,
        description: formData.description,
        objective: formData.objective,
        benefits: formData.benefits,
        benefitType: formData.benefitType,
        financialAssistanceAmount: formData.financialAssistanceAmount,
        officialUrl: formData.officialUrl,
        portalName: formData.portalName,
        sourceOfInformation: formData.sourceOfInformation,
        lastVerifiedDate: new Date().toISOString().split('T')[0],
        verificationStatus: 'verified',
        applicationStartDate: formData.applicationStartDate,
        applicationClosingDate: formData.applicationClosingDate,
        status: 'published',
        eligibilityRules: {
          minAge: parsedMinAge,
          maxAge: parsedMaxAge,
          maxFamilyIncome: parsedMaxIncome,
          allowedCategories: categoriesParsed.length > 0 ? (categoriesParsed as any) : undefined,
          educationLevels: eduParsed.length > 0 ? (eduParsed as any) : undefined,
          occupations: occParsed.length > 0 ? (occParsed as any) : undefined,
          states: formData.level === 'Central' ? ['All India'] : [formData.state],
        },
        requiredDocuments: docsArray,
        applicationProcedure: procArray,
      });
    }

    setShowAddModal(false);
  };

  // Open Edit Modal with populated data
  const handleEditClick = (scheme: Scheme) => {
    setEditingScheme(scheme);
    setFormData({
      name: scheme.name,
      shortName: scheme.shortName || '',
      slug: scheme.slug,
      category: scheme.category,
      level: scheme.level,
      state: scheme.state || 'All India',
      implementingMinistry: scheme.implementingMinistry,
      targetBeneficiaries: scheme.targetBeneficiaries.join(', '),
      description: scheme.description,
      objective: scheme.objective,
      benefits: scheme.benefits,
      benefitType: scheme.benefitType,
      financialAssistanceAmount: scheme.financialAssistanceAmount || '',
      officialUrl: scheme.officialUrl,
      portalName: scheme.portalName,
      sourceOfInformation: scheme.sourceOfInformation,
      applicationStartDate: scheme.applicationStartDate,
      applicationClosingDate: scheme.applicationClosingDate,
      minAge: scheme.eligibilityRules.minAge !== undefined ? String(scheme.eligibilityRules.minAge) : '',
      maxAge: scheme.eligibilityRules.maxAge !== undefined ? String(scheme.eligibilityRules.maxAge) : '',
      maxFamilyIncome:
        scheme.eligibilityRules.maxFamilyIncome !== undefined
          ? String(scheme.eligibilityRules.maxFamilyIncome)
          : '',
      allowedCategories: (scheme.eligibilityRules.allowedCategories || []).join(', '),
      educationLevels: (scheme.eligibilityRules.educationLevels || []).join(', '),
      occupations: (scheme.eligibilityRules.occupations || []).join(', '),
      requiredDocuments: scheme.requiredDocuments.join(', '),
      applicationProcedure: scheme.applicationProcedure.join(' -> '),
    });
    setShowAddModal(true);
  };

  // CSV Export utility
  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Name',
      'Category',
      'Level',
      'State',
      'Ministry',
      'Benefit Type',
      'Amount',
      'Income Limit',
      'Portal',
      'Closing Date',
      'Status',
    ];
    const rows = schemes.map((s) => [
      `"${s.id}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.category}"`,
      `"${s.level}"`,
      `"${s.state || 'All India'}"`,
      `"${s.implementingMinistry.replace(/"/g, '""')}"`,
      `"${s.benefitType}"`,
      `"${(s.financialAssistanceAmount || '').replace(/"/g, '""')}"`,
      `"${s.eligibilityRules.maxFamilyIncome || 'No limit'}"`,
      `"${s.portalName}"`,
      `"${s.applicationClosingDate}"`,
      `"${s.status}"`,
    ]);

    const csvBody = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', objectUrl);
    link.setAttribute('download', `SchemeConnect_Catalog_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Header */}
      <div className="bg-linear-to-r from-slate-900 via-indigo-950 to-blue-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            Nodal Administration & Master Data Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            SchemeConnect Control Center
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            SchemeConnect Master Data &amp; Scheme Verification Console
          </p>
        </div>

        {/* Global Admin Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingScheme(null);
              setFormData(createDefaultSchemeFormData());
              setShowAddModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Scheme</span>
          </button>
        </div>
      </div>

      {/* Role Elevation Notice when Citizen views Admin Portal */}
      {!isAdmin && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              You are currently viewing the Admin Console as a <strong>Citizen</strong>. Switch to{' '}
              <strong>Nodal Admin</strong> so scheme updates, verifications, and deletions persist to the backend server.
            </p>
          </div>
          <button
            type="button"
            onClick={() => switchRole('admin')}
            className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-950 text-white font-bold text-xs transition-colors whitespace-nowrap shrink-0"
          >
            Switch to Nodal Admin
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4 overflow-x-auto text-xs font-bold">
        {[
          { key: 'schemes', label: `Scheme Management (${schemes.length})`, icon: Layers },
          { key: 'analytics', label: 'Platform Analytics', icon: Sparkles },
          { key: 'users', label: 'User Accounts & Roles', icon: Users },
          { key: 'logs', label: `Audit Trail (${auditLogs.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-3 px-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'border-indigo-900 text-indigo-900 font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEME MANAGEMENT TABLE */}
      {activeTab === 'schemes' && (
        <div className="space-y-6">
          {/* Table Toolbar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scheme name or ministry..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-xl border border-slate-300 bg-white"
              >
                <option value="All">All Categories</option>
                {SCHEME_CATEGORIES_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={resetSchemesToDefault}
                className="text-[11px] font-bold text-slate-500 hover:text-blue-900 px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center gap-1"
                title="Reset scheme repository to default verified schemes"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>

          {/* Schemes Data Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Scheme Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Level / State</th>
                    <th className="p-4">Income Limit</th>
                    <th className="p-4">Deadline</th>
                    <th className="p-4">Verification</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSchemes.map((scheme) => (
                    <tr key={scheme.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-4">
                        <strong className="text-slate-900 font-bold block">{scheme.name}</strong>
                        <span className="text-[11px] text-slate-500 block truncate max-w-xs">
                          {scheme.implementingMinistry}
                        </span>
                      </td>
                      <td className="p-4 font-medium">{scheme.category}</td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            scheme.level === 'Central'
                              ? 'bg-blue-100 text-blue-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {scheme.level === 'Central' ? 'Central' : scheme.state}
                        </span>
                      </td>
                      <td className="p-4 font-semibold font-mono tabular-nums">
                        {scheme.eligibilityRules.maxFamilyIncome
                          ? `≤ ₹${scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')}`
                          : 'No Cap'}
                      </td>
                      <td className="p-4 text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {new Date(scheme.applicationClosingDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{scheme.verificationStatus === 'verified' ? 'Verified' : 'Review'}</span>
                          </span>
                          <span className="block text-[10px] text-slate-500 font-mono tabular-nums">
                            {scheme.lastVerifiedDate}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => toggleSchemeStatus(scheme.id)}
                          className={`px-2.5 py-1 rounded-full font-bold text-[10px] capitalize transition-colors flex items-center gap-1 ${
                            scheme.status === 'published'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {scheme.status === 'published' ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => verifySchemeNow(scheme.id)}
                            className="px-2 py-1 rounded-lg text-emerald-700 hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold whitespace-nowrap"
                            title="Mark official link & rules verified today"
                          >
                            Verify Today
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditClick(scheme)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 hover:bg-slate-100"
                            title="Edit scheme"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === scheme.id ? (
                            <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteScheme(scheme.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-[11px] font-bold text-red-700 hover:underline whitespace-nowrap"
                              >
                                Confirm
                              </button>
                              <span className="text-red-300">|</span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(scheme.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50"
                              title="Delete scheme"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Schemes in Database
              </span>
              <div className="text-3xl font-extrabold text-blue-950">{totalSchemes}</div>
              <p className="text-[11px] text-emerald-700 font-semibold">{publishedSchemes} Published</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Scholarships Registered
              </span>
              <div className="text-3xl font-extrabold text-indigo-900">{scholarshipsCount}</div>
              <p className="text-[11px] text-slate-500">Class 1 to Postdoc</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Welfare & Subsidies
              </span>
              <div className="text-3xl font-extrabold text-emerald-700">{welfareSchemesCount}</div>
              <p className="text-[11px] text-slate-500">Farmers, Women, Health</p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Eligibility Evaluations
              </span>
              <div className="text-3xl font-extrabold text-amber-600">4,820+</div>
              <p className="text-[11px] text-slate-500">Assessments completed</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-extrabold text-base text-slate-900">Category-Wise Distribution</h3>
            <div className="space-y-3">
              {SCHEME_CATEGORIES_LIST.map((cat) => {
                const count = schemes.filter((s) => s.category === cat).length;
                const percentage = Math.round((count / Math.max(1, totalSchemes)) * 100);
                return (
                  <div key={cat} className="space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>{cat}</span>
                      <span>
                        {count} schemes ({percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-900 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USER ACCOUNTS */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">Registered Citizen & Admin Accounts</h3>
                <p className="text-xs text-slate-500">Manage role-based privileges and account status.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">State</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Created Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">
                      Rahul Sharma
                      <span className="text-[11px] text-slate-500 block font-normal">student.rahul@example.com</span>
                    </td>
                    <td className="p-4">Karnataka</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900">
                        Citizen
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-700">Active</td>
                    <td className="p-4 text-slate-500">2026-09-01</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">
                      Rameshwar Patil
                      <span className="text-[11px] text-slate-500 block font-normal">farmer.ramesh@example.com</span>
                    </td>
                    <td className="p-4">Karnataka</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900">
                        Citizen
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-700">Active</td>
                    <td className="p-4 text-slate-500">2026-08-12</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">
                      Dr. Sunita Rao
                      <span className="text-[11px] text-slate-500 block font-normal">nodal.officer@schemeconnect.gov.in</span>
                    </td>
                    <td className="p-4">Karnataka</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-900">
                        Nodal Admin
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-700">Active</td>
                    <td className="p-4 text-slate-500">2026-06-01</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">
                      Rajesh Verma
                      <span className="text-[11px] text-slate-500 block font-normal">superadmin@schemeconnect.gov.in</span>
                    </td>
                    <td className="p-4">All India</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-900">
                        Super Admin
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-700">Active</td>
                    <td className="p-4 text-slate-500">2026-01-01</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
            <h3 className="font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              Administrative Activity Audit Trail
            </h3>

            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-start justify-between gap-3">
                  <div>
                    <span className="font-bold text-blue-900 block">{log.action}</span>
                    <p className="text-slate-700 mt-0.5">{log.details}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Admin: {log.adminEmail}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT SCHEME MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-lg text-slate-900">
                {editingScheme ? 'Edit Scheme Configuration' : 'Add New Government Scheme / Scholarship'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-500 hover:text-slate-800 text-xs font-bold"
              >
                ✕ Cancel
              </button>
            </div>

            <form onSubmit={handleSaveScheme} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Official Scheme Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. National Fellowship for OBC Students"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  >
                    {SCHEME_CATEGORIES_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jurisdiction Level</label>
                  <select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  >
                    <option value="Central">Central Scheme</option>
                    <option value="State">State Scheme</option>
                  </select>
                </div>

                {formData.level === 'State' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">State</label>
                    <select
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    >
                      {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Implementing Ministry / Department</label>
                  <input
                    type="text"
                    required
                    value={formData.implementingMinistry}
                    onChange={(e) => setFormData({ ...formData, implementingMinistry: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Ministry of Social Justice and Empowerment"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Financial Benefit Highlight</label>
                  <input
                    type="text"
                    value={formData.financialAssistanceAmount}
                    onChange={(e) => setFormData({ ...formData, financialAssistanceAmount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Up to ₹25,000/year allowance + tuition fee waiver"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Annual Family Income Ceiling (INR — leave blank for No Cap)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.maxFamilyIncome}
                    onChange={(e) => setFormData({ ...formData, maxFamilyIncome: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="Leave empty for No Income Cap"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Allowed Social Categories (comma separated)</label>
                  <input
                    type="text"
                    value={formData.allowedCategories}
                    onChange={(e) => setFormData({ ...formData, allowedCategories: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. SC, ST, OBC, EWS"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Application URL</label>
                  <input
                    type="url"
                    required
                    value={formData.officialUrl}
                    onChange={(e) => setFormData({ ...formData, officialUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Portal Name</label>
                  <input
                    type="text"
                    value={formData.portalName}
                    onChange={(e) => setFormData({ ...formData, portalName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. National Scholarship Portal"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Application Opening Date</label>
                  <input
                    type="date"
                    value={formData.applicationStartDate}
                    onChange={(e) => setFormData({ ...formData, applicationStartDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Application Closing Date</label>
                  <input
                    type="date"
                    required
                    value={formData.applicationClosingDate}
                    onChange={(e) => setFormData({ ...formData, applicationClosingDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Reliable Source of Information</label>
                  <input
                    type="text"
                    required
                    value={formData.sourceOfInformation}
                    onChange={(e) => setFormData({ ...formData, sourceOfInformation: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Ministry of Social Justice & Empowerment, Govt. of India"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Scheme Description</label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="Brief summary of the scheme..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Required Documents (comma separated)</label>
                  <input
                    type="text"
                    value={formData.requiredDocuments}
                    onChange={(e) => setFormData({ ...formData, requiredDocuments: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Income Certificate, Caste Certificate, Marksheet, Bonafide"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-900 text-white font-bold"
                >
                  {editingScheme ? 'Save Changes' : 'Create & Publish Scheme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
