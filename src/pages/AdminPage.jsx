import { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS, ROLE_LABELS } from '../lib/sampleData';

export default function AdminPage() {
  const { session, demoMode } = useAuth();
  const [users, setUsers] = useState(demoMode ? DEMO_USERS : []);
  const [loading, setLoading] = useState(!demoMode);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadUsers = useCallback(async () => {
    if (demoMode) {
      setUsers(DEMO_USERS);
      setLoading(false);
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/users', {
        headers: {
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: json.error || 'تعذر جلب المستخدمين' });
      } else {
        setUsers(json.users || []);
      }
    } catch {
      setMessage({ type: 'error', text: 'فشل الاتصال بواجهة Node.js API.' });
    } finally {
      setLoading(false);
    }
  }, [demoMode, session]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setMessage({ type: '', text: '' });
    if (demoMode) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      setMessage({ type: 'success', text: 'تم تحديث الصلاحية في الوضع التجريبي.' });
      return;
    }

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({ userId, role: newRole }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: json.error || 'تعذر تحديث الصلاحية' });
      } else {
        setUsers((prev) => prev.map((u) => (u.id === userId ? json.user : u)));
        setMessage({ type: 'success', text: 'تم تحديث صلاحية المستخدم بنجاح.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'فشل الاتصال بواجهة Node.js API.' });
    }
  };

  return (
    <div className="feed-container">
      <div className="card">
        <div className="section-header">
          <div className="section-title">
            <ShieldCheck size={22} />
            <div>
              <h2>لوحة إدارة المستخدمين والصلاحيات</h2>
              <p className="muted">تعمل عبر Node.js Serverless API على Vercel (`/api/admin/users`)</p>
            </div>
          </div>
          <button type="button" className="btn secondary sm" onClick={loadUsers}>
            <RefreshCw size={15} />
            <span>تحديث</span>
          </button>
        </div>

        {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

        {loading ? (
          <div className="empty-state">جاري تحميل قائمة المستخدمين...</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>البريد الإلكتروني</th>
                  <th>القسم</th>
                  <th>الصلاحية الحالية</th>
                  <th>تغيير الصلاحية</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.full_name || '—'}</strong>
                    </td>
                    <td dir="ltr">{u.email}</td>
                    <td>{u.department || '—'}</td>
                    <td>
                      <span className={`role-pill ${u.role}`}>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td>
                      <select
                        className="select sm"
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      >
                        <option value="student">طالب</option>
                        <option value="staff">موظف / أستاذ</option>
                        <option value="admin">مدير النظام</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
