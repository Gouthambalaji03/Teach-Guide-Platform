import React, { useEffect, useState } from 'react';
import { api, User } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertCircle,
  CheckCircle2,
  Search,
  Filter,
  ShieldAlert
} from 'lucide-react';

export const UserManagementView: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'volunteer' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.getUsers();
      setUsers(res.users);
    } catch (err: any) {
      setNotice({ type: 'error', message: err.message || 'Failed to load users.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleStatus = async (targetUser: User) => {
    const nextStatus = targetUser.accountStatus === 'active' ? 'suspended' : 'active';
    const actionWord = nextStatus === 'suspended' ? 'suspend' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionWord} the account for ${targetUser.name}?`)) {
      return;
    }
    setActionLoadingId(targetUser._id);
    setNotice(null);
    try {
      const res = await api.updateUserStatus(targetUser._id, nextStatus);
      setNotice({ type: 'success', message: res.message });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, accountStatus: nextStatus } : u))
      );
    } catch (err: any) {
      setNotice({ type: 'error', message: err.message || 'Failed to update user status.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleRole = async (targetUser: User) => {
    const nextRole = targetUser.role === 'admin' ? 'volunteer' : 'admin';
    if (!window.confirm(`Are you sure you want to change ${targetUser.name}'s role to ${nextRole.toUpperCase()}?`)) {
      return;
    }
    setActionLoadingId(targetUser._id);
    setNotice(null);
    try {
      const res = await api.updateUserRole(targetUser._id, nextRole);
      setNotice({ type: 'success', message: res.message });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, role: nextRole } : u))
      );
    } catch (err: any) {
      setNotice({ type: 'error', message: err.message || 'Failed to update user role.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.accountStatus === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-500 font-medium">Loading registered volunteers...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
              User & Access Management
            </h1>
            <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-indigo-200">
              Admin Control
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            View registered volunteers across centres, activate or suspend accounts, and manage administrative roles.
            Suspended users are immediately denied access to write operations or draft viewing.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 w-full sm:w-auto">
          <div className="bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Users</span>
            <span className="font-display font-bold text-lg text-slate-900">{users.length}</span>
          </div>
          <div className="bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">Active</span>
            <span className="font-display font-bold text-lg text-emerald-800">
              {users.filter((u) => u.accountStatus === 'active').length}
            </span>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between ${
            notice.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
          <button onClick={() => setNotice(null)} className="font-bold hover:opacity-75">
            ×
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search volunteers by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2 w-full sm:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            className="w-full sm:w-auto px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
          >
            <option value="all">All Roles</option>
            <option value="volunteer">Volunteers</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full sm:w-auto px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Accounts</option>
            <option value="suspended">Suspended Accounts</option>
          </select>
        </div>
      </div>

      {/* Mobile User Cards View (< md) */}
      <div className="block md:hidden space-y-3">
        {filteredUsers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
            No users match the search criteria.
          </div>
        ) : (
          filteredUsers.map((targetUser) => {
            const isSelf = String(targetUser._id) === String(currentUser?._id);
            const isActionLoading = actionLoadingId === targetUser._id;

            return (
              <div
                key={targetUser._id}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 text-sm truncate">{targetUser.name}</h3>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{targetUser.email}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {targetUser.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        <ShieldCheck className="w-3 h-3 text-indigo-600" /> Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        <UserCheck className="w-3 h-3 text-emerald-600" /> Volunteer
                      </span>
                    )}

                    {targetUser.accountStatus === 'active' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-[10px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-700 text-[10px] font-semibold bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                        <UserX className="w-3 h-3 text-rose-600" /> Suspended
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span className="truncate">Centre: <strong className="text-slate-700 font-medium">{targetUser.centreId || 'Main Centre'}</strong></span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {targetUser.createdAt ? new Date(targetUser.createdAt).toLocaleDateString() : '—'}
                  </span>
                </div>

                {/* Mobile Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleToggleStatus(targetUser)}
                    disabled={isSelf || isActionLoading}
                    title={isSelf ? 'Cannot suspend your own account' : targetUser.accountStatus === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                    className={`w-full py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-40 text-center ${
                      targetUser.accountStatus === 'active'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {targetUser.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                  </button>

                  <button
                    onClick={() => handleToggleRole(targetUser)}
                    disabled={isSelf || isActionLoading}
                    title={isSelf ? 'Cannot demote yourself' : targetUser.role === 'admin' ? 'Demote to Volunteer' : 'Promote to Admin'}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all disabled:opacity-40 text-center"
                  >
                    {targetUser.role === 'admin' ? 'Make Volunteer' : 'Make Admin'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Users Desktop Table (hidden on mobile, visible md+) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-100">
            <thead className="bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="px-5 py-3">Volunteer / User</th>
                <th className="px-5 py-3">Centre</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Registered</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No users match the search criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((targetUser) => {
                  const isSelf = String(targetUser._id) === String(currentUser?._id);
                  const isActionLoading = actionLoadingId === targetUser._id;

                  return (
                    <tr key={targetUser._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{targetUser.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">{targetUser.email}</div>
                      </td>

                      <td className="px-5 py-4 text-slate-600">{targetUser.centreId || 'Main Centre'}</td>

                      <td className="px-5 py-4">
                        {targetUser.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                            <ShieldCheck className="w-3 h-3 text-indigo-600" /> Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                            <UserCheck className="w-3 h-3 text-emerald-600" /> Volunteer
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {targetUser.accountStatus === 'active' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-semibold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                            <UserX className="w-3 h-3 text-rose-600" /> Suspended
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {targetUser.createdAt ? new Date(targetUser.createdAt).toLocaleDateString() : '—'}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Toggle Status (Active / Suspend) */}
                          <button
                            onClick={() => handleToggleStatus(targetUser)}
                            disabled={isSelf || isActionLoading}
                            title={isSelf ? 'Cannot suspend your own account' : targetUser.accountStatus === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 ${
                              targetUser.accountStatus === 'active'
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {targetUser.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                          </button>

                          {/* Toggle Role (Admin / Volunteer) */}
                          <button
                            onClick={() => handleToggleRole(targetUser)}
                            disabled={isSelf || isActionLoading}
                            title={isSelf ? 'Cannot demote yourself' : targetUser.role === 'admin' ? 'Demote to Volunteer' : 'Promote to Admin'}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all disabled:opacity-40"
                          >
                            {targetUser.role === 'admin' ? 'Make Volunteer' : 'Make Admin'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
