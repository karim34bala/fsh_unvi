import { useState } from 'react';
import { GraduationCap, LogIn, UserPlus, IdCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS } from '../lib/sampleData';

export default function AuthPage() {
  const { signIn, signInWithMatricule, signUp } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [matricule, setMatricule] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    setLoading(true);

    try {
      if (mode === 'student') {
        const { error } = await signInWithMatricule(matricule.trim(), password.trim());
        if (error) {
          setMessage({ type: 'error', text: error.message || 'تعذر تسجيل دخول الطالب' });
        }
      } else if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) {
          setMessage({ type: 'error', text: error.message || 'تعذر تسجيل الدخول' });
        }
      } else {
        if (!fullName.trim()) {
          setMessage({ type: 'error', text: 'يرجى إدخال الاسم الكامل.' });
          return;
        }
        const { error } = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          department,
        });
        if (error) {
          setMessage({ type: 'error', text: error.message || 'تعذر إنشاء الحساب' });
        } else {
          setMessage({
            type: 'success',
            text: 'تم إنشاء الحساب بنجاح! تحقق من بريدك الإلكتروني لتفعيل الحساب إن كان التأكيد مفعّلاً.',
          });
          setMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div className="auth-brand">
          <span className="brand-icon large">
            <GraduationCap size={30} />
          </span>
          <h1>بوابة التواصل الجامعي</h1>
          <p className="muted">منصة إدارة كلية العلوم الإنسانية — FSH University</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setMessage({ type: '', text: '' });
            }}
          >
            <LogIn size={16} />
            <span>دخول بالبريد</span>
          </button>
          <button
            type="button"
            className={mode === 'student' ? 'active' : ''}
            onClick={() => {
              setMode('student');
              setMessage({ type: '', text: '' });
            }}
          >
            <IdCard size={16} />
            <span>طالب (رقم التسجيل)</span>
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => {
              setMode('signup');
              setMessage({ type: '', text: '' });
            }}
          >
            <UserPlus size={16} />
            <span>حساب جديد</span>
          </button>
        </div>

        {mode === 'student' && (
          <div className="alert info">
            في حالة العمل مع صديق (ثنائية) يكفي تسجيل من طالب واحد فقط.
          </div>
        )}

        {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'student' ? (
            <>
              <label className="field">
                <span>رقم التسجيل</span>
                <input
                  type="text"
                  className="input"
                  required
                  dir="ltr"
                  value={matricule}
                  onChange={(e) => setMatricule(e.target.value)}
                  placeholder="exp: 202331233001 (annee + mat de bac)"
                />
              </label>

              <label className="field">
                <span>كلمة المرور (تاريخ الإزدياد)</span>
                <input
                  type="password"
                  className="input"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="exp: 31122001"
                />
              </label>
            </>
          ) : (
            <>
              {mode === 'signup' && (
                <>
                  <label className="field">
                    <span>الاسم الكامل</span>
                    <input
                      type="text"
                      className="input"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="مثال: أحمد بن محمد"
                    />
                  </label>

                  <label className="field">
                    <span>القسم أو المصلحة</span>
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
                </>
              )}

              <label className="field">
                <span>البريد الإلكتروني الجامعي</span>
                <input
                  type="email"
                  className="input"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                />
              </label>

              <label className="field">
                <span>كلمة المرور</span>
                <input
                  type="password"
                  className="input"
                  required
                  minLength={6}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </label>
            </>
          )}

          <button type="submit" className="btn primary full" disabled={loading}>
            {loading
              ? 'جاري المعالجة...'
              : mode === 'student'
                ? 'دخول الطالب'
                : mode === 'login'
                  ? 'دخول إلى المنصة'
                  : 'إنشاء الحساب'}
          </button>
        </form>
      </div>
    </div>
  );
}
