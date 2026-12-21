import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../utils/format';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => ({ ...p, [e.target.name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setServerError(apiError(err, 'Registration failed.'));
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
        <h2 className="auth-title">Create your account</h2>
        <p className="auth-sub">Join your team and respond to incidents faster.</p>

        {serverError && <div className="form-error-banner">{serverError}</div>}

        <form onSubmit={onSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label">Full name</label>
            <input
              name="name"
              className={`form-control form-control-dark ${errors.name ? 'is-invalid' : ''}`}
              placeholder="Alex Morgan"
              value={form.name}
              onChange={onChange}
              autoComplete="name"
            />
            {errors.name && <div className="invalid-feedback d-block">{errors.name}</div>}
          </div>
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
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              className={`form-control form-control-dark ${errors.password ? 'is-invalid' : ''}`}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={onChange}
              autoComplete="new-password"
            />
            {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
          </div>
          <div className="mb-4">
            <label className="form-label">Confirm password</label>
            <input
              type="password"
              name="confirmPassword"
              className={`form-control form-control-dark ${errors.confirmPassword ? 'is-invalid' : ''}`}
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChange={onChange}
              autoComplete="new-password"
            />
            {errors.confirmPassword && <div className="invalid-feedback d-block">{errors.confirmPassword}</div>}
          </div>
          <p className="auth-note">Accounts are created with responder access. Admin access is provisioned by a controlled seed/setup process.</p>
          <button type="submit" className="btn btn-primary-brand w-100" disabled={submitting}>
            <UserPlus size={16} />
            <span>{submitting ? 'Creating account...' : 'Create account'}</span>
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
      <div className="auth-side">
        <div className="auth-side-inner">
          <p className="auth-side-kicker">Built for engineering teams</p>
          <h3>One place for operational response.</h3>
          <p>Track service health, triage alerts, and manage incident resolution with accountability.</p>
          <ul className="auth-side-list">
            <li>Service ownership and status visibility</li>
            <li>Alert-to-incident workflow</li>
            <li>Resolution history and audit trail</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
