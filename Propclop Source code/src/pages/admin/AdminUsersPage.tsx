import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { RoleShell } from '../../components/Layout/RoleShell';
import { ADMIN_NAV } from './AdminDashboardPage';
import * as adminApi from '../../api/admin';
import { Profile } from '../../types';
import { Badge } from '../../components/shared/Badge';
import { Select } from '../../components/shared/Input';

export function AdminUsersPage() {
  useDocumentTitle('Users');
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Fix a wrong account type chosen at signup. Server-side, this only allows broker/owner/buyer.
  async function changeRole(user: Profile, role: 'broker' | 'owner' | 'buyer') {
    if (role === user.role) return;
    if (!window.confirm(`Change ${user.business_name || user.name} from ${user.role} to ${role}? Their dashboard and tools change immediately.`)) return;
    setBusyId(user.id);
    setError('');
    try {
      await adminApi.setUserRole(user.id, role);
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, role } : u)));
    } catch (err: any) {
      setError(err.message || 'Could not change this user\'s role.');
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    adminApi.getAllUsers().then(setUsers).finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? users : users.filter((u) => u.role === filter);

  return (
    <RoleShell navItems={ADMIN_NAV}>
      <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Users</h1>
        <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-[160px]">
          <option value="all">All roles</option>
          <option value="broker">Brokers</option>
          <option value="owner">Owners</option>
          <option value="buyer">Buyers</option>
          <option value="admin">Admins</option>
        </Select>
      </div>

      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{error}</p>}
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="card divide-y">
          {filtered.map((u) => (
            <div key={u.id} className="p-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-medium">{u.business_name || u.name}</p>
                <p className="text-sm text-gray-500">
                  {u.business_name ? u.name : ''}{u.business_name && u.phone ? ' · ' : ''}{u.phone || ''}
                  {!u.business_name && !u.phone ? 'No phone on file' : ''}
                </p>
                {u.role === 'broker' && (
                  <p className="text-xs mt-0.5">
                    {u.rera_number ? (
                      <span className="text-gray-600">RERA {u.rera_number}</span>
                    ) : (
                      <span className="text-yellow-700">No RERA number provided</span>
                    )}
                  </p>
                )}
              </div>
              {u.role === 'admin' ? (
                <Badge value={u.role} />
              ) : (
                <select
                  aria-label={`Account type for ${u.business_name || u.name}`}
                  value={u.role}
                  disabled={busyId === u.id}
                  onChange={(e) => changeRole(u, e.target.value as 'broker' | 'owner' | 'buyer')}
                  className="text-sm border border-gray-300 rounded-md px-2 py-1 bg-white capitalize disabled:opacity-50"
                >
                  <option value="broker">Broker</option>
                  <option value="owner">Owner</option>
                  <option value="buyer">Buyer</option>
                </select>
              )}
            </div>
          ))}
        </div>
      )}
    </RoleShell>
  );
}
