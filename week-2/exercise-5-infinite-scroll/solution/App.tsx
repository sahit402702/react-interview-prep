import React, { useState } from 'react';
import useInfiniteScroll from './useInfiniteScroll';

// ============================================================================
// MOCK DATA
// ============================================================================

interface Post {
  id: number;
  title: string;
  body: string;
  author: string;
  date: string;
}

const TOTAL_POSTS = 100;
const PAGE_SIZE = 20;

/** Simulates an API call with pagination */
const fetchPosts = async (
  page: number,
  signal: AbortSignal
): Promise<{ data: Post[]; hasMore: boolean }> => {
  // Simulate network delay
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 500 + Math.random() * 500);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

  const start = (page - 1) * PAGE_SIZE;
  const end = start + PAGE_SIZE;

  const data: Post[] = Array.from({ length: Math.min(PAGE_SIZE, TOTAL_POSTS - start) }, (_, i) => ({
    id: start + i + 1,
    title: `Post #${start + i + 1}: Understanding React Patterns`,
    body: `This is the content of post ${start + i + 1}. It covers important React concepts like hooks, context, and performance optimization that are essential for senior interviews.`,
    author: ['Alice', 'Bob', 'Charlie', 'Diana', 'Ethan'][Math.floor(Math.random() * 5)],
    date: new Date(2024, 0, start + i + 1).toLocaleDateString(),
  }));

  return {
    data,
    hasMore: end < TOTAL_POSTS,
  };
};

// ============================================================================
// APP COMPONENT
// ============================================================================

function App() {
  const { items, loading, error, hasMore, sentinelRef, retry, reset } =
    useInfiniteScroll<Post>({
      fetchData: fetchPosts,
    });

  const [showScrollTop, setShowScrollTop] = useState(false);

  // Show "scroll to top" button after scrolling down
  React.useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1>Infinite Scroll Demo</h1>
        <p style={{ color: '#6b7280' }}>
          Loaded {items.length} of {TOTAL_POSTS} posts. Scroll down to load more.
        </p>
        <button onClick={reset} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Reset List
        </button>
      </div>

      {/* Post List */}
      {items.map((post) => (
        <article
          key={post.id}
          style={{
            padding: '1.25rem',
            marginBottom: '1rem',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            backgroundColor: 'white',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem' }}>{post.title}</h3>
          <p style={{ color: '#4b5563', margin: '0 0 0.75rem', lineHeight: 1.6 }}>
            {post.body}
          </p>
          <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
            By {post.author} • {post.date}
          </div>
        </article>
      ))}

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
          <div style={{
            width: 32, height: 32, border: '3px solid #e5e7eb',
            borderTopColor: '#3b82f6', borderRadius: '50%',
            animation: 'spin 0.6s linear infinite', margin: '0 auto 0.5rem'
          }} />
          Loading more posts...
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#dc2626' }}>
          <p>Failed to load posts: {error.message}</p>
          <button onClick={retry} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
            Retry
          </button>
        </div>
      )}

      {/* End of List */}
      {!hasMore && items.length > 0 && (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
          🎉 You've reached the end! ({items.length} posts total)
        </div>
      )}

      {/* Sentinel Element — IntersectionObserver watches this */}
      <div ref={sentinelRef} style={{ height: 1 }} />

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{
            position: 'fixed', bottom: '2rem', right: '2rem',
            width: 48, height: 48, borderRadius: '50%',
            backgroundColor: '#3b82f6', color: 'white',
            border: 'none', fontSize: '1.25rem', cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
          aria-label="Scroll to top"
        >
          ↑
        </button>
      )}
    </div>
  );
}

export default App;
