/**
 * SchemeConnect India - Top Navigation Bar
 * Features national civic identity, notifications, and direct access to all scheme & eligibility pages.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Bell,
  User,
  Shield,
  Menu,
  X,
  Layers,
  GraduationCap,
  HeartHandshake,
  Landmark,
  HelpCircle,
  Scale,
  Calendar,
  Sprout,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';
import { useSchemes } from '../../context/SchemeContext.tsx';
import { NotificationItem } from '../../types/index.ts';
import { formatNotificationDate } from '../../utils/notificationEngine.ts';

function getNotificationStatusBadge(n: NotificationItem): { label: string; className: string } {
  if (n.status === 'expired' || n.status === 'archived') {
    return { label: 'Expired', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
  if (n.status === 'closing_soon') {
    return { label: 'Closing Soon', className: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (n.status === 'upcoming') {
    return { label: 'Upcoming', className: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (n.type === 'status_update') {
    return { label: 'Status Update', className: 'bg-blue-50 text-blue-800 border-blue-200' };
  }
  if (n.type === 'new_scheme') {
    return { label: 'Announcement', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  return { label: 'Active', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
}

export const Navbar: React.FC = () => {
  const {
    notifications,
    expiredNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    refreshNotifications,
    isRefreshingNotifications,
    compareIds,
  } = useSchemes();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [schemesDropdownOpen, setSchemesDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationTab, setNotificationTab] = useState<'active' | 'expired'>('active');
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const schemesDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSchemesDropdownOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setSchemesDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (schemesDropdownRef.current && !schemesDropdownRef.current.contains(e.target as Node)) {
        setSchemesDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleToggleNotifications = () => {
    const nextOpen = !notificationsOpen;
    setNotificationsOpen(nextOpen);
    if (nextOpen) {
      setNotificationTab('active');
      void refreshNotifications();
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    markNotificationRead(item.id);
    if (item.relatedSchemeId) {
      setNotificationsOpen(false);
      navigate(`/schemes?scheme=${encodeURIComponent(item.relatedSchemeId)}`);
    }
  };

  const displayedNotifications = notificationTab === 'active' ? notifications : expiredNotifications;

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Top National Civic Accent Strip */}
      <div className="h-1 w-full bg-linear-to-r from-amber-500 via-white to-emerald-600" />

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-18">
          {/* Logo & National Emblem Motif */}
          <Link to="/" className="flex items-center gap-2.5 group focus:outline-none shrink-0 whitespace-nowrap">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-linear-to-br from-blue-900 to-indigo-800 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200 shrink-0">
              <Landmark className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-blue-950 font-sans whitespace-nowrap">
                  Scheme<span className="text-emerald-700">Connect</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-orange-100 text-orange-800 uppercase tracking-widest border border-orange-200 whitespace-nowrap shrink-0">
                  India
                </span>
              </div>
              <p className="hidden xl:block text-[11px] text-slate-500 font-medium tracking-tight whitespace-nowrap">
                National Scholarships & Welfare Discovery
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links — grouped cleanly to prevent overlap on laptop widths */}
          <nav className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className={`px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive('/') ? 'text-blue-900 bg-blue-50/80 font-bold' : 'text-slate-600 hover:text-blue-900 hover:bg-slate-50'
              }`}
            >
              Home
            </Link>

            {/* Grouped Schemes Dropdown */}
            <div className="relative shrink-0" ref={schemesDropdownRef}>
              <button
                type="button"
                onClick={() => setSchemesDropdownOpen((open) => !open)}
                aria-expanded={schemesDropdownOpen}
                aria-haspopup="menu"
                className={`px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  ['/scholarships', '/farmers', '/government-schemes', '/welfare-schemes', '/schemes'].some((p) =>
                    isActive(p)
                  )
                    ? 'text-blue-900 bg-blue-50/80 font-bold'
                    : 'text-slate-600 hover:text-blue-900 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Schemes</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                    schemesDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {schemesDropdownOpen && (
                <div
                  role="menu"
                  className="absolute left-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50"
                >
                  <Link
                    to="/scholarships"
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/scholarships') ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Scholarships</span>
                  </Link>
                  <Link
                    to="/farmers"
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/farmers') ? 'bg-emerald-50 text-emerald-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Sprout className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Farmer Schemes</span>
                  </Link>
                  <Link
                    to="/government-schemes"
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/government-schemes') ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Landmark className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Govt Schemes</span>
                  </Link>
                  <Link
                    to="/welfare-schemes"
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive('/welfare-schemes') ? 'bg-rose-50 text-rose-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <HeartHandshake className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Welfare Benefits</span>
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                  <Link
                    to="/schemes"
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                      isActive('/schemes') ? 'bg-blue-50 text-blue-900' : 'text-blue-800 hover:bg-blue-50'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>Browse All Schemes</span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/deadlines"
              className={`px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isActive('/deadlines') ? 'text-blue-900 bg-blue-50/80 font-bold' : 'text-slate-600 hover:text-blue-900 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Deadlines</span>
            </Link>

            <Link
              to="/compare"
              className={`px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isActive('/compare') ? 'text-blue-900 bg-blue-50/80 font-bold' : 'text-slate-600 hover:text-blue-900 hover:bg-slate-50'
              }`}
            >
              <Scale className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Compare{compareIds.length > 0 ? ` (${compareIds.length})` : ''}</span>
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Primary Action: Check Eligibility CTA */}
            <Link
              to="/checker"
              className="inline-flex items-center gap-1.5 bg-linear-to-r from-blue-900 to-indigo-900 hover:from-blue-950 hover:to-indigo-950 text-white px-3 py-2 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Eligibility</span>
            </Link>

            {/* Dashboard Direct Shortcut */}
            <Link
              to="/dashboard"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                isActive('/dashboard')
                  ? 'border-blue-300 bg-blue-50 text-blue-950'
                  : 'border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <User className="w-3.5 h-3.5 text-blue-800 shrink-0" />
              <span>Dashboard</span>
            </Link>

            {/* Notifications Dropdown */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={handleToggleNotifications}
                className="relative p-2 rounded-xl text-slate-600 hover:text-blue-900 hover:bg-slate-100 transition-colors focus:outline-none"
                title="Notifications"
                aria-label="View notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell className="w-5 h-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 bg-red-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center">
                    {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-blue-900" />
                      <h4 className="font-bold text-sm text-slate-900">Notifications</h4>
                      {unreadNotificationsCount > 0 && (
                        <span className="text-[11px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">
                          {unreadNotificationsCount} new
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void refreshNotifications()}
                        disabled={isRefreshingNotifications}
                        className="p-1 rounded-md text-slate-500 hover:text-blue-900 hover:bg-slate-100 transition-colors disabled:opacity-50"
                        title="Refresh notifications"
                        aria-label="Refresh notifications"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingNotifications ? 'animate-spin' : ''}`} />
                      </button>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-blue-800 hover:text-blue-950 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Separate Upcoming/Active vs Expired Deadlines */}
                  <div className="grid grid-cols-2 gap-1.5 mt-2.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setNotificationTab('active')}
                      className={`text-xs font-semibold py-1.5 px-2 rounded-lg transition-colors ${
                        notificationTab === 'active'
                          ? 'bg-white text-blue-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Upcoming & Updates ({notifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotificationTab('expired')}
                      className={`text-xs font-semibold py-1.5 px-2 rounded-lg transition-colors ${
                        notificationTab === 'expired'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Expired ({expiredNotifications.length})
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto mt-2">
                    {displayedNotifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        {notificationTab === 'active' ? 'No new notifications' : 'No expired deadlines'}
                      </p>
                    ) : (
                      displayedNotifications.map((n) => {
                        const badge = getNotificationStatusBadge(n);
                        const isExpired = n.status === 'expired' || n.status === 'archived';
                        return (
                          <div
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`py-3 px-2.5 rounded-lg cursor-pointer transition-colors ${
                              isExpired
                                ? 'opacity-80 hover:bg-slate-50'
                                : !n.isRead
                                ? 'bg-blue-50/60 hover:bg-blue-50'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`text-xs font-bold leading-snug ${
                                  isExpired
                                    ? 'text-slate-600'
                                    : n.status === 'closing_soon'
                                    ? 'text-red-700'
                                    : n.type === 'new_scheme'
                                    ? 'text-emerald-700'
                                    : 'text-blue-900'
                                }`}
                              >
                                {n.title}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                                {!n.isRead && !isExpired && (
                                  <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 mt-1.5">
                              <span>{formatNotificationDate(n.date)}</span>
                              {n.deadlineDate && (
                                <span className={isExpired ? 'text-slate-500' : 'text-slate-500 font-medium'}>
                                  {isExpired ? 'Closed' : 'Deadline'}: {formatNotificationDate(n.deadlineDate)}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-blue-900 hover:bg-slate-100"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/checker"
              onClick={() => setMobileMenuOpen(false)}
              className="col-span-2 flex items-center justify-center gap-2 bg-blue-900 text-white py-2.5 rounded-xl font-bold text-sm shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Check Eligibility Now
            </Link>
            <Link
              to="/scholarships"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              Scholarships
            </Link>
            <Link
              to="/farmers"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/80 text-emerald-950 text-xs font-bold"
            >
              <Sprout className="w-4 h-4 text-emerald-700" />
              Farmers Schemes
            </Link>
            <Link
              to="/government-schemes"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <Landmark className="w-4 h-4 text-emerald-600" />
              Govt Schemes
            </Link>
            <Link
              to="/welfare-schemes"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <HeartHandshake className="w-4 h-4 text-rose-600" />
              Welfare Schemes
            </Link>
            <Link
              to="/schemes"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <Layers className="w-4 h-4 text-blue-600" />
              Browse All
            </Link>
            <Link
              to="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <Scale className="w-4 h-4 text-blue-700" />
              Compare ({compareIds.length})
            </Link>
            <Link
              to="/deadlines"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <Calendar className="w-4 h-4 text-amber-600" />
              Deadlines
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm font-semibold text-slate-700"
            >
              <User className="w-4 h-4 text-slate-500" />
              Citizen Dashboard & My Profile
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm font-semibold text-indigo-700"
            >
              <Shield className="w-4 h-4 text-indigo-600" />
              Admin Portal
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm font-semibold text-slate-700"
            >
              <HelpCircle className="w-4 h-4 text-slate-500" />
              How It Works & FAQ
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
