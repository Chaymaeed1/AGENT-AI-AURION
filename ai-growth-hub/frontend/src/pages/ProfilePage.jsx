import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';
import { useUser } from '../context/UserContext';

// ── Reusable Tag Input ────────────────────────────────────
const TagInput = ({ tags, onChange, placeholder }) => {
  const [inputVal, setInputVal] = useState('');

  const addTag = (val) => {
    const trimmed = val.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInputVal('');
  };

  const removeTag = (tag) => onChange(tags.filter((t) => t !== tag));

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputVal);
    }
    if (e.key === 'Backspace' && !inputVal && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="tag-input-wrapper" onClick={() => document.activeElement.blur()}>
      {tags.map((tag) => (
        <span key={tag} className="tag">
          {tag}
          <button className="tag-remove" onClick={() => removeTag(tag)} type="button">×</button>
        </span>
      ))}
      <input
        className="tag-input"
        value={inputVal}
        onChange={(e) => setInputVal(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => inputVal.trim() && addTag(inputVal)}
        placeholder={tags.length === 0 ? placeholder : 'Add more…'}
      />
    </div>
  );
};

// ─────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, logout } = useUser();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [goals, setGoals] = useState([]);
  const [skills, setSkills] = useState([]);
  const [tone, setTone] = useState('friendly and motivating');
  const [language, setLanguage] = useState('English');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const userInitial = user?.email?.[0]?.toUpperCase() || 'U';

  // Load existing profile on mount
  useEffect(() => {
    const load = async () => {
      try {
        const res = await profileAPI.get();
        const p = res.data.profile;
        if (p.name)  setName(p.name);
        if (p.goals?.length) setGoals(p.goals);
        if (p.skills?.length) setSkills(p.skills);
        if (p.preferences?.tone) setTone(p.preferences.tone);
        if (p.preferences?.language) setLanguage(p.preferences.language);
      } catch (e) {
        setError('Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await profileAPI.update({
        name,
        goals,
        skills,
        preferences: { tone, language },
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">🧠</div>
            Aurion
          </div>
          <button className="btn-new-chat" onClick={() => navigate('/chat')}>
            <span>＋</span> New Chat
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/chat" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            💬 Chat
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            👤 My Profile
          </NavLink>
        </nav>

        <div style={{ flex: 1 }} />

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{userInitial}</div>
            <span className="user-email">{user?.email}</span>
            <button className="btn-logout" onClick={logout} title="Logout">⏏</button>
          </div>
        </div>
      </aside>

      {/* ── Profile content ── */}
      <main className="main-content">
        <div className="profile-page">
          <div className="profile-header">
            <h1>Your Profile</h1>
            <p>This is how Aurion knows you. The more you fill in, the smarter and more personal the AI becomes.</p>
          </div>

          {error && <div className="auth-error" style={{ marginBottom: '20px' }}>{error}</div>}

          <form onSubmit={handleSave}>
            {/* ── Identity ── */}
            <div className="profile-card">
              <div className="profile-card-title">👤 Identity</div>
              <div className="form-group">
                <label className="form-label" htmlFor="profile-name">Your Name</label>
                <input
                  id="profile-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Chayma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            {/* ── Goals ── */}
            <div className="profile-card">
              <div className="profile-card-title">🎯 Your Goals</div>
              <div className="form-group">
                <label className="form-label">What do you want to achieve?</label>
                <TagInput
                  tags={goals}
                  onChange={setGoals}
                  placeholder="Type a goal and press Enter…"
                />
                <small style={{ color: 'var(--clr-text-dim)', fontSize: '12px', marginTop: '6px', display: 'block' }}>
                  e.g. "Become a senior developer" · "Launch a SaaS" · "Learn machine learning"
                </small>
              </div>
            </div>

            {/* ── Skills ── */}
            <div className="profile-card">
              <div className="profile-card-title">⚡ Your Skills</div>
              <div className="form-group">
                <label className="form-label">What are you already good at?</label>
                <TagInput
                  tags={skills}
                  onChange={setSkills}
                  placeholder="Type a skill and press Enter…"
                />
                <small style={{ color: 'var(--clr-text-dim)', fontSize: '12px', marginTop: '6px', display: 'block' }}>
                  e.g. "React" · "Python" · "UI Design" · "Project Management"
                </small>
              </div>
            </div>

            {/* ── Preferences ── */}
            <div className="profile-card">
              <div className="profile-card-title">⚙️ AI Preferences</div>
              <div className="form-group">
                <label className="form-label" htmlFor="pref-tone">Communication Tone</label>
                <select
                  id="pref-tone"
                  className="form-input"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                >
                  <option value="friendly and motivating">Friendly & Motivating</option>
                  <option value="professional and concise">Professional & Concise</option>
                  <option value="casual and fun">Casual & Fun</option>
                  <option value="direct and no-nonsense">Direct & No-nonsense</option>
                  <option value="coaching and supportive">Coaching & Supportive</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="pref-lang">Language</label>
                <select
                  id="pref-lang"
                  className="form-input"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="English">English</option>
                  <option value="French">French</option>
                  <option value="Arabic">Arabic</option>
                  <option value="Spanish">Spanish</option>
                  <option value="German">German</option>
                </select>
              </div>
            </div>

            {/* ── Save ── */}
            <div className="profile-save-row">
              <button id="btn-save-profile" type="submit" className="btn-save" disabled={saving}>
                {saving ? 'Saving…' : 'Save Profile'}
              </button>
              {saved && (
                <span className="save-success">
                  ✅ Profile saved! Aurion now knows you better.
                </span>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
