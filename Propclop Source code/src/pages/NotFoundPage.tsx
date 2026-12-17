import React from 'react';
import { Logo } from '../components/shared/Logo';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex items-center border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
      </header>
      <main id="main" className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold text-gray-400 mb-2">404</p>
          <h1 className="font-serif text-3xl text-gray-900 mb-3">We couldn't find that page</h1>
          <p className="text-gray-500 mb-6">The link may be old, or the listing may have been sold or taken down.</p>
          <div className="flex items-center justify-center gap-3">
            <Link to="/search" className="bg-brand-900 text-white px-5 py-2.5 rounded-md font-semibold text-sm hover:bg-brand-800 transition-colors">
              Browse homes
            </Link>
            <Link to="/" className="text-sm font-medium text-gray-600 hover:text-gray-900">Go to homepage</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
