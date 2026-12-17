import React, { useEffect, useState } from 'react';
import { Modal } from '../shared/Modal';
import { Input } from '../shared/Input';
import { Button } from '../shared/Button';
import { useAuth } from '../../context/AuthContext';
import { supportsRera, updateMyProfile, ProfileUpdate } from '../../api/profile';
import { toE164India } from '../../lib/phone';

const ROLE_LABEL: Record<string, string> = {
  broker: 'Broker account',
  owner: 'Homeowner account',
  buyer: 'Buyer / renter account',
  admin: 'Propclop team',
};

export function AccountSettingsModal({ onClose }: { onClose: () => void }) {
  const { profile, session, refreshProfile } = useAuth();
  const isBroker = profile?.role === 'broker';
  const [form, setForm] = useState({
    name: profile?.name || '',
    business_name: profile?.business_name || '',
    phone: profile?.phone || '',
    rera_number: profile?.rera_number || '',
  });
  const [rera, setRera] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isBroker) supportsRera().then(setRera);
  }, [isBroker]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaved(false);
    if (!form.name.trim()) {
      setError('Please enter your name.');
      return;
    }
    const phone = form.phone.trim() ? toE164India(form.phone) : null;
    if (form.phone.trim() && !phone) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (profile?.role === 'owner' && !phone) {
      setError('Homeowners need a mobile number so propclop can reach you about buyers.');
      return;
    }
    const changes: ProfileUpdate = { name: form.name.trim(), phone };
    if (isBroker) {
      changes.business_name = form.business_name.trim() || null;
      if (rera) changes.rera_number = form.rera_number.trim().toUpperCase() || null;
    }
    setSaving(true);
    try {
      await updateMyProfile(changes);
      await refreshProfile();
      setForm((f) => ({ ...f, phone: phone || '' }));
      setSaved(true);
    } catch (err: any) {
      setError(err.message || 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Account settings" onClose={onClose}>
      <form onSubmit={handleSave} className="flex flex-col gap-3">
        <p className="text-sm text-gray-500">
          {ROLE_LABEL[profile?.role || ''] || 'Account'} · {session?.user.email}
        </p>
        <Input label="Your name" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        {isBroker && (
          <Input label="Business name" placeholder="e.g. Rao & Co. Realty" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
        )}
        <Input
          label={isBroker ? 'Mobile number (shown to buyers for WhatsApp)' : 'Mobile number'}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        {isBroker && rera && (
          <div>
            <Input
              label="RERA registration number"
              placeholder="e.g. A51900012345"
              maxLength={60}
              value={form.rera_number}
              onChange={(e) => setForm({ ...form, rera_number: e.target.value })}
            />
            <p className="text-xs text-gray-500 mt-1">Shown on your public profile and listings. Buyers trust registered agents more.</p>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
        {saved && !error && <p className="text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">Saved.</p>}
        <Button type="submit" disabled={saving} className="mt-1">{saving ? 'Saving…' : 'Save changes'}</Button>
      </form>
    </Modal>
  );
}
