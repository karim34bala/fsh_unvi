import { useState, useRef } from 'react';
import { Camera, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS, ROLE_LABELS } from '../lib/sampleData';

export default function ProfilePage() {
  const { profile, demoMode, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [department, setDepartment] = useState(profile?.department || DEPARTMENTS[0]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileRef = useRef(null);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    if (demoMode || !supabase) {
      setMessage({ type: 'info', text: 'في الوضع التجريبي لا يتم حفظ التعديلات في قاعدة البيانات.' });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim(), department })
        .eq('id', profile.id);
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        await refreshProfile();
        setMessage({ type: 'success', text: 'تم تحديث الملف الشخصي بنجاح.' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (demoMode || !supabase) {
      setMessage({ type: 'info', text: 'اربط Supabase Storage لتفعيل رفع الصور الشخصية.' });
      return;
    }

    setUploading(true);
    setMessage({ type: '', text: '' });
    try {
      const ext = file.name.split('.').pop();
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });

      if (uploadError) {
        setMessage({ type: 'error', text: uploadError.message });
        return;
      }

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', profile.id);

      if (updateError) {
        setMessage({ type: 'error', text: updateError.message });
      } else {
        await refreshProfile();
        setMessage({ type: 'success', text: 'تم تحديث الصورة الشخصية.' });
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="narrow-container">
      <div className="card profile-card">
        <div className="profile-header">
          <div className="avatar-upload">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.full_name} className="avatar xl" />
            ) : (
              <span className="avatar xl placeholder">
                {(profile?.full_name || 'م').charAt(0)}
              </span>
            )}
            <button
              type="button"
              className="avatar-edit-btn"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              title="تغيير الصورة الشخصية"
            >
              <Camera size={16} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarChange}
            />
          </div>
          <div>
            <h2>{profile?.full_name || 'مستخدم'}</h2>
            <p className="muted" dir="ltr">
              {profile?.email}
            </p>
            <span className={`role-pill ${profile?.role || 'student'}`}>
              {ROLE_LABELS[profile?.role] || 'طالب'}
            </span>
          </div>
        </div>

        {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

        <form onSubmit={handleSave} className="profile-form">
          <label className="field">
            <span>الاسم الكامل</span>
            <input
              type="text"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>القسم / المصلحة</span>
            <select
              className="select"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" className="btn primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
