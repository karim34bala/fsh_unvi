import { useState, useRef } from 'react';
import { Paperclip, Image as ImageIcon, Pin, Send, X } from 'lucide-react';
import { POST_CATEGORIES, formatFileSize } from '../lib/sampleData';
import { useAuth } from '../context/AuthContext';

export default function PostComposer({ onSubmit }) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('إداري');
  const [isPinned, setIsPinned] = useState(false);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const canPin = profile?.role === 'admin' || profile?.role === 'staff';

  const handleFilesChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = [];
    for (const file of selected) {
      if (file.size > 10 * 1024 * 1024) {
        setError(`الملف "${file.name}" يتجاوز الحد الأقصى المسموح به (10 MB).`);
        continue;
      }
      valid.push(file);
    }
    setFiles((prev) => [...prev, ...valid].slice(0, 5));
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !content.trim()) {
      setError('يرجى إدخال عنوان ومحتوى المنشور.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit({
        title: title.trim(),
        content: content.trim(),
        category,
        isPinned: canPin && isPinned,
        files,
      });
      if (result?.error) {
        setError(result.error);
      } else {
        setTitle('');
        setContent('');
        setCategory('إداري');
        setIsPinned(false);
        setFiles([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card composer" onSubmit={handleSubmit}>
      <div className="composer-header">
        <span className="avatar md placeholder">
          {(profile?.full_name || 'م').charAt(0)}
        </span>
        <div>
          <h3>نشر إعلان أو موضوع جديد</h3>
          <p className="muted">شارك التحديثات، القرارات الإدارية، الصور والملفات الرسمية</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <input
        type="text"
        className="input"
        placeholder="عنوان المنشور أو الإعلان..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={160}
      />

      <textarea
        className="textarea"
        placeholder="اكتب التفاصيل هنا..."
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      {files.length > 0 && (
        <div className="selected-files">
          {files.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="file-chip">
              {file.type.startsWith('image/') ? <ImageIcon size={15} /> : <Paperclip size={15} />}
              <span className="file-chip-name">{file.name}</span>
              <span className="muted">{formatFileSize(file.size)}</span>
              <button type="button" onClick={() => removeFile(idx)} aria-label="إزالة الملف">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="composer-footer">
        <div className="composer-controls">
          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {POST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip size={16} />
            <span>إرفاق ملف / صورة</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
            onChange={handleFilesChange}
          />

          {canPin && (
            <label className="pin-toggle">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
              />
              <Pin size={15} />
              <span>تثبيت</span>
            </label>
          )}
        </div>

        <button type="submit" className="btn primary" disabled={submitting}>
          <Send size={16} />
          <span>{submitting ? 'جاري النشر...' : 'نشر'}</span>
        </button>
      </div>
    </form>
  );
}
