import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, X } from 'lucide-react';
import { isSupabaseConfigured, signInWithEmail, signUpWithEmail } from '../lib/supabase';
import { Badge, Button, Input } from './ui';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onAuthenticated }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
        onAuthenticated();
        onClose();
      } else {
        const res = await signUpWithEmail(email.trim(), password, fullName.trim());
        if (res.needsEmailConfirmation) {
          setInfo('Account created. Check your email inbox to confirm your address before signing in.');
        } else {
          onAuthenticated();
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="relative w-full max-w-md rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1.5 text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)] cursor-pointer"
          aria-label="Close sign in dialog"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div className="space-y-1.5">
          <Badge variant="info">
            <Lock className="h-3 w-3" strokeWidth={1.5} />
            Account &amp; private storage
          </Badge>
          <h2 id="auth-modal-title" className="text-[18px] font-semibold text-[var(--fs-text)]">
            {mode === 'signin' ? 'Sign in to FormSense' : 'Create a FormSense account'}
          </h2>
          <p className="text-[13px] text-[var(--fs-text-muted)]">
            Save field explanations, checklists, and private uploads under your account.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-lg border border-[var(--fs-warn-border)] bg-[var(--fs-warn-bg)] p-3.5 text-[12px] text-[var(--fs-warn-text)] space-y-1">
            <p className="font-semibold">Supabase configuration missing</p>
            <p>
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code>frontend/.env</code> to enable cloud sign-in.
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {mode === 'signup' && (
              <Input
                label="Full name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ananya Rao"
              />
            )}

            <Input
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <Input
              label="Password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-3 text-[12px] text-[var(--fs-danger-text)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--fs-success-border)] bg-[var(--fs-success-bg)] p-3 text-[12px] text-[var(--fs-success-text)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{info}</span>
              </div>
            )}

            <Button type="submit" variant="primary" loading={loading} className="w-full">
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>

            <p className="text-center text-[12px] text-[var(--fs-text-muted)]">
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setError(null);
                  setInfo(null);
                }}
                className="font-medium text-[var(--fs-primary)] hover:underline cursor-pointer"
              >
                {mode === 'signin' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
