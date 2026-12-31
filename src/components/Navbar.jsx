import {
  GraduationCap,
  Home,
  BookOpen,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../lib/sampleData';

export default function Navbar({ activeTab, setActiveTab }) {
  const { profile, demoMode, signOut, switchDemoRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'feed', label: 'المنشورات والإعلانات', icon: Home },
    { id: 'memoire', label: 'مناقشات الماستر', icon: BookOpen },
    { id: 'profile', label: 'الملف الشخصي', icon: User },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ id: 'admin', label: 'لوحة الإدارة', icon: ShieldCheck });
  }

  const handleSelect = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button className="brand" onClick={() => handleSelect('feed')} type="button">
          <span className="brand-icon">
            <GraduationCap size={22} />
          </span>
          <span className="brand-text">
            <strong>بوابة التواصل الجامعي</strong>
            <small>FSH University</small>
          </span>
        </button>

        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activeTab === id ? 'active' : ''}`}
              onClick={() => handleSelect(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {demoMode && (
            <select
              className="demo-role-select"
              value={profile?.role || 'admin'}
              onChange={(e) => switchDemoRole(e.target.value)}
              title="تجربة الأدوار في الوضع التجريبي"
            >
              <option value="admin">معاينة: مدير</option>
              <option value="staff">معاينة: موظف</option>
              <option value="student">معاينة: طالب</option>
            </select>
          )}

          <div className="nav-user">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.full_name} className="avatar sm" />
            ) : (
              <span className="avatar sm placeholder">
                {(profile?.full_name || 'م').charAt(0)}
              </span>
            )}
            <div className="nav-user-meta">
              <span className="nav-user-name">{profile?.full_name || 'مستخدم'}</span>
              <span className="nav-user-role">
                {ROLE_LABELS[profile?.role] || 'طالب'}
              </span>
            </div>
          </div>

          {!demoMode && (
            <button
              type="button"
              className="icon-btn danger"
              onClick={signOut}
              title="تسجيل الخروج"
            >
              <LogOut size={18} />
            </button>
          )}

          <button
            type="button"
            className="icon-btn mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="القائمة"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
