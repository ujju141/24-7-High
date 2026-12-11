/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { VenueProvider } from './context/VenueContext';
import { CustomerHome } from './components/customer/CustomerHome';
import { AdminLayout } from './components/admin/AdminLayout';
import { AuthModal } from './components/AuthModal';
import { AdminModuleKey } from './types';

function AppShell() {
  const [viewMode, setViewMode] = useState<'customer' | 'admin'>('customer');
  const [adminInitialModule, setAdminInitialModule] = useState<AdminModuleKey>('overview');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleEnterAdmin = (initialModule: 'overview' | 'ai-bi' = 'overview') => {
    setAdminInitialModule(initialModule);
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitToCustomer = () => {
    setViewMode('customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {viewMode === 'customer' ? (
        <CustomerHome
          onOpenAuth={() => setAuthModalOpen(true)}
          onEnterAdmin={handleEnterAdmin}
        />
      ) : (
        <AdminLayout
          key={adminInitialModule}
          initialModule={adminInitialModule}
          onExitToCustomer={handleExitToCustomer}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <VenueProvider>
          <AppShell />
        </VenueProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
