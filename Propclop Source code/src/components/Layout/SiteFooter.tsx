import React from 'react';
import { Link } from 'react-router-dom';

// Public-page footer with the legal links every page needs. Kept separate from the
// legal pages themselves so the policy text isn't shipped in the main bundle.
export function SiteFooter() {
  return (
    <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-400 border-t border-gray-100">
      <p>© {new Date().getFullYear()} propclop — every listing verified before it goes live.</p>
      <nav className="flex gap-5">
        <Link to="/search" className="hover:text-gray-700">Browse homes</Link>
        <Link to="/pricing" className="hover:text-gray-700">For brokers</Link>
        <Link to="/privacy" className="hover:text-gray-700">Privacy</Link>
        <Link to="/terms" className="hover:text-gray-700">Terms</Link>
      </nav>
    </footer>
  );
}
