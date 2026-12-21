import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../utils/format';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login(form.email.trim(), form.password);
      navigate('/');
    } catch (err) {
      setServerError(apiError(err, 'Login failed. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <div className="auth-brand">
          <div className="brand-mark"><Activity size={22} /></div>
          <span className="brand-name">PulseOps</span>
          <span className="brand-sub">Lite</span>
        </div>
        <h2 className="auth-title">Sign in to your workspace</h2>
        <p className="auth-sub">Monitor services, track alerts, and manage incidents.</p>

        {location.state?.registered && <div className="notice-banner mb-3">Account created successfully. Please sign in.</div>}
        {serverError && <div className="form-error-banner">{serverError}</div>}

        <form onSubmit={onSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              name="email"
              className={`form-control form-control-dark ${errors.email ? 'is-invalid' : ''}`}
              placeholder="you@company.com"
              value={form.email}
              onChange={onChange}
              autoComplete="email"
            />
            {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
          </div>
          <div className="mb-4">
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              className={`form-control form-control-dark ${errors.password ? 'is-invalid' : ''}`}
              placeholder="Enter your password"
              value={form.password}
              onChange={onChange}
              autoComplete="current-password"
            />
            {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
          </div>
          <button type="submit" className="btn btn-primary-brand w-100" disabled={submitting}>
            <LogIn size={16} />
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
      <div className="auth-side">
        <div className="auth-side-inner">
          <p className="auth-side-kicker">Incident Management</p>
          <h3>Stay ahead of outages.</h3>
          <p>Centralize alerts, coordinate responders, and resolve incidents with a clear operational workflow.</p>
          <div className="auth-side-stats">
            <div><span className="stat-num">Real-time</span><span className="stat-label">Alert ingestion</span></div>
            <div><span className="stat-num">Tracked</span><span className="stat-label">Incident lifecycle</span></div>
            <div><span className="stat-num">Clear</span><span className="stat-label">Service health</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
