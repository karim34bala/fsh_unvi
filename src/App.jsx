import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import FeedPage from './pages/FeedPage';
import MemoirePage from './pages/MemoirePage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';

function AppContent() {
  const { user, profile, loading, demoMode } = useAuth();
  const [activeTab, setActiveTab] = useState('feed');

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>جاري تحميل البوابة الجامعية...</p>
      </div>
    );
  }

  if (!demoMode && !user) {
    return <AuthPage />;
  }

  const currentTab = activeTab === 'admin' && profile?.role !== 'admin' ? 'feed' : activeTab;

  return (
    <div className="app-shell">
      <Navbar activeTab={currentTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {currentTab === 'feed' && <FeedPage />}
        {currentTab === 'memoire' && <MemoirePage />}
        {currentTab === 'profile' && <ProfilePage />}
        {currentTab === 'admin' && <AdminPage />}
      </main>
      <footer className="app-footer">
        <p>© {new Date().getFullYear()} بوابة التواصل الجامعي — FSH University • مبنية بـ React + Node.js + Supabase</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
