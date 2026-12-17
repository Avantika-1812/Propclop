import React from 'react';
import { IconInbox } from './Icon';

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center py-16 px-4">
      <div className="w-14 h-14 mx-auto mb-4 rounded-full border border-gray-200 flex items-center justify-center text-gray-300">
        <IconInbox className="w-6 h-6" />
      </div>
      <p className="text-base font-semibold text-gray-700">{title}</p>
      {subtitle && <p className="text-sm mt-1 text-gray-400">{subtitle}</p>}
    </div>
  );
}
