import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from './Button';

export function UpgradeGate({ feature }: { feature: string }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 gap-3 animate-fade-up">
      <p className="text-lg font-semibold text-gray-900">{feature} is on the Growth plan and above</p>
      <p className="text-sm text-gray-500 max-w-sm">Upgrade to unlock {feature.toLowerCase()} and the rest of Growth's features.</p>
      <Link to="/pricing"><Button className="mt-2">View plans</Button></Link>
    </div>
  );
}
