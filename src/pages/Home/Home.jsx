import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSearch } from '../../context/SearchContext';
import './Home.css';

const Home = () => {
  const { isLoggedIn, username } = useAuth();
  const { allReviews } = useSearch();

  const stats = useMemo(() => {
    if (!allReviews || allReviews.length === 0) return null;

    const total    = allReviews.length;
    const avgRating = (allReviews.reduce((s, r) => s + (r.rating || 0), 0) / total).toFixed(1);
    const favorites = allReviews.filter((r) => r.isFavorite).length;

    // Most common genre
    const genreCounts = {};
    allReviews.forEach((r) => {
      if (r.genre) genreCounts[r.genre] = (genreCounts[r.genre] || 0) + 1;
    });
    const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    // Most common origin
    const originCounts = {};
    allReviews.forEach((r) => {
      if (r.dramaOrigin) originCounts[r.dramaOrigin] = (originCounts[r.dramaOrigin] || 0) + 1;
    });
    const topOrigin = Object.entries(originCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    // Watch status breakdown
    const statusCounts = { completed: 0, watching: 0, dropped: 0, plan_to_watch: 0 };
    allReviews.forEach((r) => {
      if (r.watchStatus && statusCounts[r.watchStatus] !== undefined) {
        statusCounts[r.watchStatus]++;
      } else {
        statusCounts.completed++;
      }
    });

    // Total rewatches
    const totalRewatches = allReviews.reduce((s, r) => s + (r.rewatchCount || 0), 0);

    return { total, avgRating, favorites, topGenre, topOrigin, statusCounts, totalRewatches };
  }, [allReviews]);

  return (
    <div className="home-container">
      <div className="home-content">

        {/* ── Welcome header ── */}
        <h1 className="home-title">
          {isLoggedIn ? `Welcome back, ${username}!` : 'Welcome to BOYC'}
        </h1>
        <p className="home-description">
          Your personal drama &amp; anime critic diary
        </p>

        {/* ── Stats Dashboard (logged-in only) ── */}
        {isLoggedIn && stats && (
          <section className="stats-section" aria-label="Your library stats">
            <h2 className="stats-heading">Your Library Stats</h2>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon stat-icon--film" aria-hidden="true"></span>
                <span className="stat-value">{stats.total}</span>
                <span className="stat-label">Total Reviews</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-icon--star" aria-hidden="true"></span>
                <span className="stat-value">{stats.avgRating}</span>
                <span className="stat-label">Avg Rating</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-icon--heart" aria-hidden="true"></span>
                <span className="stat-value">{stats.favorites}</span>
                <span className="stat-label">Favorites</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-icon--rewatch" aria-hidden="true"></span>
                <span className="stat-value">{stats.totalRewatches}</span>
                <span className="stat-label">Rewatches</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-icon--genre" aria-hidden="true"></span>
                <span className="stat-value stat-value--text">{stats.topGenre}</span>
                <span className="stat-label">Top Genre</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-icon--origin" aria-hidden="true"></span>
                <span className="stat-value stat-value--text">{stats.topOrigin}</span>
                <span className="stat-label">Top Origin</span>
              </div>
            </div>

            {/* Watch status breakdown */}
            <div className="status-breakdown">
              <h3 className="breakdown-heading">Watch Status Breakdown</h3>
              <div className="breakdown-bars">
                {[
                  { key: 'completed',     label: 'Completed',     color: 'var(--status-completed)' },
                  { key: 'watching',      label: 'Watching',      color: 'var(--status-watching)' },
                  { key: 'plan_to_watch', label: 'Plan to Watch', color: 'var(--status-plan-to-watch)' },
                  { key: 'dropped',       label: 'Dropped',       color: 'var(--status-dropped)' },
                ].map(({ key, label, color }) => {
                  const count = stats.statusCounts[key] || 0;
                  const pct   = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={key} className="breakdown-row">
                      <span className="breakdown-label">{label}</span>
                      <div className="breakdown-track">
                        <div
                          className="breakdown-fill"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                      <span className="breakdown-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ── CTA for guests ── */}
        {!isLoggedIn && (
          <div className="home-cta">
            <p className="cta-text">Log in to track your dramas and see your personal stats.</p>
          </div>
        )}

        {/* ── Feature cards ── */}
        <div className="home-features">
          <Link to="/add-review" className="feature-card feature-link">
            <span className="feature-icon feature-icon--write" aria-hidden="true"></span>
            <h3>Add a Review</h3>
            <p>Log a new drama with rating, genre, watch status, and your personal take.</p>
          </Link>

          <Link to="/library" className="feature-card feature-link">
            <span className="feature-icon feature-icon--library" aria-hidden="true"></span>
            <h3>My Library</h3>
            <p>Browse, filter, sort and manage all your saved drama reviews in one place.</p>
          </Link>

          <div className="feature-card">
            <span className="feature-icon feature-icon--trophy" aria-hidden="true"></span>
            <h3>Top Rated</h3>
            <p>Go to Library &rarr; Sort by Highest Rated to find your personal top picks.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
