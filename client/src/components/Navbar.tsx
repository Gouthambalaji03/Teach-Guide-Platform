import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  BookOpen,
  LayoutDashboard,
  Library,
  FileEdit,
  CheckSquare,
  Layers,
  Printer,
  LogOut,
  ShieldCheck,
  UserCheck,
  Users,
  Menu,
  X,
  ChevronDown
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  pendingReviewCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab, pendingReviewCount = 0 }) => {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const handleTabClick = (tab: string) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    setAdminMenuOpen(false);
  };

  // Get user initials for avatar
  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-all w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1.5 sm:gap-4">
          
          {/* Brand - Responsive scaling */}
          <div
            className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0 group select-none py-1"
            onClick={() => handleTabClick('dashboard')}
            title="Teach Guide - Grade 10 Mathematics"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-brand-600 via-brand-500 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-brand-500/25 group-hover:scale-105 transition-transform shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-display font-bold text-base sm:text-lg text-slate-900 tracking-tight whitespace-nowrap">
                  Teach Guide
                </span>
                <span className="hidden sm:inline-flex bg-brand-50 text-brand-700 text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-semibold border border-brand-200/80 shadow-2xs whitespace-nowrap">
                  Grade 10 Math
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 font-medium tracking-tight whitespace-nowrap">
                Common Collaboration Platform
              </p>
            </div>
          </div>

          {/* Navigation Links - Desktop */}
          <nav className="hidden lg:flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => handleTabClick('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-brand-50 text-brand-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleTabClick('library')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                currentTab === 'library'
                  ? 'bg-brand-50 text-brand-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <Library className="w-3.5 h-3.5 shrink-0" />
              <span>Library</span>
            </button>

            {!isAdmin && (
              <button
                onClick={() => handleTabClick('contributions')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  currentTab === 'contributions'
                    ? 'bg-brand-50 text-brand-700 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <FileEdit className="w-3.5 h-3.5 shrink-0" />
                <span>My Drafts</span>
              </button>
            )}

            <button
              onClick={() => handleTabClick('curriculum')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                currentTab === 'curriculum'
                  ? 'bg-brand-50 text-brand-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Curriculum</span>
            </button>

            {isAdmin && (
              <>
                <div className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />

                <button
                  onClick={() => handleTabClick('reviews')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all relative ${
                    currentTab === 'reviews'
                      ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                  <span>Reviews</span>
                  {pendingReviewCount > 0 && (
                    <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-pulse shadow-xs">
                      {pendingReviewCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => handleTabClick('users')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    currentTab === 'users'
                      ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                  <span>Volunteers</span>
                </button>

                <button
                  onClick={() => handleTabClick('publishing')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    currentTab === 'publishing'
                      ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                  <span>Publishing</span>
                </button>
              </>
            )}
          </nav>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* User Pill */}
            <div className="flex items-center sm:gap-2.5 p-0.5 sm:pl-2 sm:py-1 sm:pr-3 rounded-full sm:bg-slate-50 sm:border sm:border-slate-200/70 shadow-2xs">
              <div
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0 cursor-default"
                title={`${user?.name} (${user?.role})`}
              >
                {getInitials(user?.name)}
              </div>
              <div className="text-left hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-800 truncate max-w-[120px]">
                    {user?.name}
                  </span>
                  {isAdmin ? (
                    <span className="inline-flex items-center gap-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold px-1.5 py-0.2 rounded border border-indigo-200">
                      <ShieldCheck className="w-3 h-3 text-indigo-600" /> Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-1.5 py-0.2 rounded border border-emerald-200">
                      <UserCheck className="w-3 h-3 text-emerald-600" /> Volunteer
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-medium truncate max-w-[120px]">
                  {user?.centreId || 'Central Office'}
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              title="Sign Out"
              aria-label="Sign out"
              className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 sm:p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl lg:hidden transition-all border border-slate-200"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 px-2 border-t border-slate-100 bg-white/95 backdrop-blur-md animate-fadeIn space-y-1">
            {/* User Info inside Mobile Drawer */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {getInitials(user?.name)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{user?.name}</div>
                  <div className="text-[10px] text-slate-500 font-medium">{user?.centreId || 'Central Office'}</div>
                </div>
              </div>
              {isAdmin ? (
                <span className="inline-flex items-center gap-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-200">
                  <ShieldCheck className="w-3 h-3 text-indigo-600" /> Admin
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                  <UserCheck className="w-3 h-3 text-emerald-600" /> Volunteer
                </span>
              )}
            </div>

            {/* Current Curriculum Badge */}
            <div className="px-3 py-1.5 flex items-center justify-between text-[11px] text-slate-500 font-medium bg-slate-100/70 rounded-lg mb-2">
              <span>Curriculum Standard:</span>
              <span className="font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200">
                Grade 10 Math
              </span>
            </div>
            <button
              onClick={() => handleTabClick('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-brand-600" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleTabClick('library')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentTab === 'library'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Library className="w-4 h-4 text-brand-600" />
              <span>Library</span>
            </button>

            {!isAdmin && (
              <button
                onClick={() => handleTabClick('contributions')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  currentTab === 'contributions'
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FileEdit className="w-4 h-4 text-brand-600" />
                <span>My Drafts</span>
              </button>
            )}

            <button
              onClick={() => handleTabClick('curriculum')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                currentTab === 'curriculum'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4 text-brand-600" />
              <span>Curriculum</span>
            </button>

            {isAdmin && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Admin Tools
                </div>
                <button
                  onClick={() => handleTabClick('reviews')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    currentTab === 'reviews'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                    <span>Reviews</span>
                  </div>
                  {pendingReviewCount > 0 && (
                    <span className="bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {pendingReviewCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => handleTabClick('users')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    currentTab === 'users'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Volunteers</span>
                </button>

                <button
                  onClick={() => handleTabClick('publishing')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    currentTab === 'publishing'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Printer className="w-4 h-4 text-indigo-600" />
                  <span>Publishing</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
