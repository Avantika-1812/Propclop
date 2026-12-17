import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { TeamMember } from '../types';
import * as teamApi from '../api/team';
import { Button } from '../components/shared/Button';
import { Input, Select } from '../components/shared/Input';
import { Modal } from '../components/shared/Modal';
import { EmptyState } from '../components/shared/EmptyState';
import { usePlan } from '../hooks/usePlan';
import { Link } from 'react-router-dom';

const EMPTY_FORM = { name: '', phone: '', role: 'agent' };

export function TeamPage() {
  useDocumentTitle('Team');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const { limits } = usePlan();

  function load() {
    teamApi.getTeamMembers().then(setMembers).finally(() => setLoading(false));
  }
  useEffect(load, []);

  const atLimit = limits.teamSeats !== null && members.length >= limits.teamSeats;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      await teamApi.createTeamMember(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } catch (err: any) {
      setFormError(err.message || 'Could not add team member');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this team member? Any deals assigned to them will become unassigned.')) return;
    try {
      await teamApi.deleteTeamMember(id);
    } catch (err: any) {
      alert(err?.message || 'Could not remove this team member.');
    }
    load();
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Team</h1>
        <Button onClick={() => (atLimit ? setFormError('limit') : setShowForm(true))}>+ Add Team Member</Button>
      </div>
      {atLimit && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          You've reached your plan's team seat limit. <Link to="/pricing" className="underline font-medium">Upgrade</Link> for more seats.
        </p>
      )}

      {loading ? (
        <p className="text-gray-500">Loading team...</p>
      ) : members.length === 0 ? (
        <EmptyState title="No team members yet" subtitle="Add agents to assign deals to them." />
      ) : (
        <div className="card divide-y">
          {members.map((m) => (
            <div key={m.id} className="p-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-medium">{m.name}</p>
                <p className="text-sm text-gray-500">{m.phone || 'No phone'} • <span className="capitalize">{m.role}</span></p>
              </div>
              <Button variant="ghost" onClick={() => handleDelete(m.id)}>Remove</Button>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title="Add Team Member" onClose={() => setShowForm(false)}>
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="agent">Agent</option>
              <option value="senior_agent">Senior Agent</option>
              <option value="admin">Admin</option>
            </Select>
            {formError && formError !== 'limit' && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{formError}</p>}
            <Button type="submit" className="mt-2">Save</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
