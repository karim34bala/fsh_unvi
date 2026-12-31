import { useState } from 'react';
import {
  Pin,
  Trash2,
  MessageSquare,
  FileText,
  Download,
  Send,
} from 'lucide-react';
import {
  ROLE_LABELS,
  formatRelativeDate,
  formatFileSize,
} from '../lib/sampleData';
import { useAuth } from '../context/AuthContext';

export default function PostCard({ post, onDeletePost, onAddComment, onDeleteComment }) {
  const { profile } = useAuth();
  const [showComments, setShowComments] = useState((post.comments?.length || 0) > 0);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const author = post.profiles || {};
  const canDelete = profile?.id === post.author_id || profile?.role === 'admin';

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      await onAddComment(post.id, commentText.trim());
      setCommentText('');
      setShowComments(true);
    } finally {
      setSendingComment(false);
    }
  };

  const categoryClass =
    post.category === 'عاجل'
      ? 'badge urgent'
      : post.category === 'أكاديمي'
        ? 'badge academic'
        : post.category === 'نشاط'
          ? 'badge activity'
          : 'badge admin';

  return (
    <article className={`card post-card ${post.is_pinned ? 'pinned' : ''}`}>
      <div className="post-header">
        <div className="post-author">
          {author.avatar_url ? (
            <img src={author.avatar_url} alt={author.full_name} className="avatar md" />
          ) : (
            <span className="avatar md placeholder">
              {(author.full_name || 'م').charAt(0)}
            </span>
          )}
          <div>
            <div className="post-author-row">
              <strong>{author.full_name || 'مستخدم الجامعة'}</strong>
              <span className={`role-pill ${author.role || 'student'}`}>
                {ROLE_LABELS[author.role] || 'طالب'}
              </span>
            </div>
            <div className="post-meta">
              <span>{author.department || 'العلوم الإنسانية'}</span>
              <span>•</span>
              <span>{formatRelativeDate(post.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="post-header-actions">
          {post.is_pinned && (
            <span className="pin-badge">
              <Pin size={13} />
              مثبت
            </span>
          )}
          <span className={categoryClass}>{post.category}</span>
          {canDelete && (
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => onDeletePost(post.id)}
              title="حذف المنشور"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <h3 className="post-title">{post.title}</h3>
      <p className="post-content">{post.content}</p>

      {post.attachments && post.attachments.length > 0 && (
        <div className="attachments-list">
          {post.attachments.map((att) => {
            const isImage = att.file_type?.startsWith('image/');
            if (isImage && att.file_url && att.file_url !== '#') {
              return (
                <a
                  key={att.id}
                  href={att.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="attachment-image-link"
                >
                  <img src={att.file_url} alt={att.file_name} className="attachment-image" />
                </a>
              );
            }
            return (
              <a
                key={att.id}
                href={att.file_url || '#'}
                target={att.file_url && att.file_url !== '#' ? '_blank' : undefined}
                rel="noreferrer"
                className="attachment-file"
                onClick={(e) => {
                  if (!att.file_url || att.file_url === '#') e.preventDefault();
                }}
              >
                <FileText size={18} />
                <div className="attachment-file-meta">
                  <span>{att.file_name}</span>
                  <small className="muted">{formatFileSize(att.file_size)}</small>
                </div>
                <Download size={16} className="muted" />
              </a>
            );
          })}
        </div>
      )}

      <div className="post-footer">
        <button
          type="button"
          className="text-btn"
          onClick={() => setShowComments((prev) => !prev)}
        >
          <MessageSquare size={16} />
          <span>التعليقات ({post.comments?.length || 0})</span>
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          {(post.comments || []).map((comment) => {
            const cAuthor = comment.profiles || {};
            const canDeleteComment =
              profile?.id === comment.author_id || profile?.role === 'admin';
            return (
              <div key={comment.id} className="comment-item">
                <span className="avatar sm placeholder">
                  {(cAuthor.full_name || 'م').charAt(0)}
                </span>
                <div className="comment-body">
                  <div className="comment-meta">
                    <strong>{cAuthor.full_name || 'مستخدم'}</strong>
                    <span className="muted">{formatRelativeDate(comment.created_at)}</span>
                    {canDeleteComment && (
                      <button
                        type="button"
                        className="icon-btn tiny danger"
                        onClick={() => onDeleteComment(post.id, comment.id)}
                        title="حذف التعليق"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <p>{comment.content}</p>
                </div>
              </div>
            );
          })}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <input
              type="text"
              className="input"
              placeholder="أضف تعليقاً أو استفساراً..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button
              type="submit"
              className="btn primary sm"
              disabled={sendingComment || !commentText.trim()}
            >
              <Send size={15} />
              <span>إرسال</span>
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
