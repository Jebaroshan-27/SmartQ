import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import FirstRunModal from '../common/FirstRunModal';

export default function PublicLayout() {
  const location = useLocation();

  // Authentication pages that should not display the footer and should fit cleanly in viewport
  const authRoutes = ['/login', '/register', '/forgot-password', '/complete-profile'];
  const isAuthPage = authRoutes.includes(location.pathname);

  return (
    <div
      className={`flex flex-col bg-surface-ivory text-on-surface font-body ${
        isAuthPage ? 'h-screen h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      <FirstRunModal />
      <PublicHeader />
      <main
        className={`flex-1 flex flex-col min-w-0 ${
          isAuthPage ? 'h-[calc(100dvh-64px)] overflow-y-auto' : ''
        }`}
      >
        <Outlet />
      </main>
      {!isAuthPage && <PublicFooter />}
    </div>
  );
}
