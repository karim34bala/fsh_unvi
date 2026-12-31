import { useEffect, useState, useCallback, useMemo } from 'react';
import { Search, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, DEMO_POSTS } from '../lib/sampleData';
import PostComposer from '../components/PostComposer';
import PostCard from '../components/PostCard';

export default function FeedPage() {
  const { profile, demoMode } = useAuth();
  const [posts, setPosts] = useState(demoMode ? DEMO_POSTS : []);
  const [loading, setLoading] = useState(!demoMode);
  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const fetchPosts = useCallback(async () => {
    if (demoMode || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('posts')
      .select(`
        id,
        author_id,
        title,
        content,
        category,
        is_pinned,
        created_at,
        profiles ( id, full_name, role, department, avatar_url ),
        attachments ( id, file_url, file_path, file_name, file_type, file_size ),
        comments (
          id,
          author_id,
          content,
          created_at,
          profiles ( id, full_name, role, avatar_url )
        )
      `)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      const normalized = (data || []).map((post) => ({
        ...post,
        comments: [...(post.comments || [])].sort(
          (a, b) => new Date(a.created_at) - new Date(b.created_at)
        ),
      }));
      setPosts(normalized);
    }
    setLoading(false);
  }, [demoMode]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleCreatePost = async ({ title, content, category, isPinned, files }) => {
    if (demoMode || !supabase) {
      const newPost = {
        id: `demo-${Date.now()}`,
        author_id: profile.id,
        title,
        content,
        category,
        is_pinned: isPinned,
        created_at: new Date().toISOString(),
        profiles: profile,
        attachments: files.map((file, idx) => ({
          id: `demo-att-${Date.now()}-${idx}`,
          file_name: file.name,
          file_type: file.type || 'application/octet-stream',
          file_size: file.size,
          file_url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '#',
        })),
        comments: [],
      };
      setPosts((prev) => [newPost, ...prev]);
      return { error: null };
    }

    const { data: postData, error: postError } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        title,
        content,
        category,
        is_pinned: isPinned,
      })
      .select()
      .single();

    if (postError) {
      return { error: postError.message };
    }

    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${profile.id}/${postData.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from('post-attachments')
        .upload(filePath, file, { upsert: false });

      if (uploadError) {
        return { error: `تم إنشاء المنشور لكن فشل رفع الملف "${file.name}": ${uploadError.message}` };
      }

      const { data: publicUrlData } = supabase.storage
        .from('post-attachments')
        .getPublicUrl(filePath);

      await supabase.from('attachments').insert({
        post_id: postData.id,
        file_url: publicUrlData.publicUrl,
        file_path: filePath,
        file_name: file.name,
        file_type: file.type || 'application/octet-stream',
        file_size: file.size,
      });
    }

    await fetchPosts();
    return { error: null };
  };

  const handleDeletePost = async (postId) => {
    if (demoMode || !supabase) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      return;
    }

    const target = posts.find((p) => p.id === postId);
    if (target?.attachments?.length) {
      const paths = target.attachments.map((a) => a.file_path).filter(Boolean);
      if (paths.length) {
        await supabase.storage.from('post-attachments').remove(paths);
      }
    }

    const { error: deleteError } = await supabase.from('posts').delete().eq('id', postId);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  const handleAddComment = async (postId, text) => {
    if (demoMode || !supabase) {
      const comment = {
        id: `demo-c-${Date.now()}`,
        author_id: profile.id,
        content: text,
        created_at: new Date().toISOString(),
        profiles: profile,
      };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p
        )
      );
      return;
    }

    const { data, error: commentError } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        author_id: profile.id,
        content: text,
      })
      .select('id, author_id, content, created_at, profiles ( id, full_name, role, avatar_url )')
      .single();

    if (commentError) {
      setError(commentError.message);
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), data] } : p
        )
      );
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (demoMode || !supabase) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: (p.comments || []).filter((c) => c.id !== commentId) }
            : p
        )
      );
      return;
    }

    const { error: delError } = await supabase.from('comments').delete().eq('id', commentId);
    if (delError) {
      setError(delError.message);
    } else {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: (p.comments || []).filter((c) => c.id !== commentId) }
            : p
        )
      );
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchCategory = selectedCategory === 'الكل' || post.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        post.title?.toLowerCase().includes(q) ||
        post.content?.toLowerCase().includes(q) ||
        post.profiles?.full_name?.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <div className="feed-container">
      {demoMode && (
        <div className="alert info">
          <Info size={18} />
          <div>
            <strong>الوضع التجريبي مفعّل:</strong> لم يتم ربط مفاتيح Supabase بعد. أضف{' '}
            <code>VITE_SUPABASE_URL</code> و <code>VITE_SUPABASE_ANON_KEY</code> في ملف{' '}
            <code>.env</code> أو إعدادات Vercel لتفعيل قاعدة البيانات وتسجيل الدخول والتخزين الفعلي.
          </div>
        </div>
      )}

      {error && <div className="alert error">{error}</div>}

      <PostComposer onSubmit={handleCreatePost} />

      <div className="card filter-bar">
        <div className="category-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="search-box">
          <Search size={16} className="muted" />
          <input
            type="text"
            placeholder="بحث في المنشورات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">جاري تحميل المنشورات...</div>
      ) : filteredPosts.length === 0 ? (
        <div className="card empty-state">لا توجد منشورات مطابقة حالياً.</div>
      ) : (
        <div className="posts-stack">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDeletePost={handleDeletePost}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
            />
          ))}
        </div>
      )}
    </div>
  );
}
