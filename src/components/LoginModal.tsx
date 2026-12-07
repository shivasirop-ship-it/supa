import { FormEvent, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, KeyRound, Lock, User, X } from 'lucide-react';
import { DqrUser } from '../types';
import { verifyUserCredentialsInSupabase } from '../lib/supabase';
import {
  checkLoginThrottle,
  clearLoginThrottle,
  hashPin,
  recordLoginFailure,
  redactPlaintextPin,
  verifyPin,
} from '../utils/pinAuth';
import { WhatsAppContactBox } from './Crowns';

interface LoginModalProps {
  open: boolean;
  users: DqrUser[];
  onClose: () => void;
  onSuccess: (user: DqrUser) => void;
  onRefreshUsers?: () => Promise<DqrUser[]>;
  onSyncMatchedUser?: (user: DqrUser) => void;
}

export function LoginModal({
  open,
  users,
  onClose,
  onSuccess,
  onRefreshUsers,
  onSyncMatchedUser,
}: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!open) {
      setPin('');
      setShowPin(false);
      setError('');
      return;
    }
    setError('');
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (verifying) return;
    setError('');

    const cleanUser = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanUser) {
      setError('Please enter your username.');
      return;
    }
    if (!/^\d{4,9}$/.test(cleanPin)) {
      setError('PIN must be 4 to 9 numeric digits.');
      return;
    }

    const throttle = checkLoginThrottle(cleanUser);
    if (throttle.blocked) {
      setError(
        `Too many unsuccessful sign-in attempts. Please wait ${throttle.waitSeconds}s before trying again.`
      );
      return;
    }

    setVerifying(true);
    let match: DqrUser | undefined;
    try {
      const candidateList = onRefreshUsers
        ? await onRefreshUsers()
        : users;
      const candidate = candidateList.find(
        (u) => u.username.toLowerCase() === cleanUser
      );

      const liveResult = await verifyUserCredentialsInSupabase(
        cleanUser,
        cleanPin,
        candidate?.pinHash
      );

      if (liveResult.status === 'ok') {
        onSyncMatchedUser?.(liveResult.user);
        match = liveResult.user;
      } else if (liveResult.status === 'invalid') {
        const failure = recordLoginFailure(cleanUser);
        if (failure.lockedSeconds > 0) {
          setError(
            `Too many incorrect attempts. Sign-in locked for ${failure.lockedSeconds}s.`
          );
        } else {
          setError('Invalid username or PIN. Contact Admin if you need access.');
        }
        return;
      } else {
        // Offline / disconnected fallback: verify salted PBKDF2 hash or legacy PIN locally
        if (candidate) {
          const localCheck = await verifyPin(
            cleanPin,
            candidate.pinHash,
            candidate.pin
          );
          if (localCheck.valid) {
            if (localCheck.needsUpgrade || !candidate.pinHash) {
              const newHash = await hashPin(cleanPin);
              match = redactPlaintextPin({
                ...candidate,
                pinHash: newHash,
                pin: '',
              });
              onSyncMatchedUser?.(match);
            } else {
              match = redactPlaintextPin(candidate);
            }
          }
        }
      }
    } finally {
      setVerifying(false);
    }

    if (!match) {
      const failure = recordLoginFailure(cleanUser);
      if (failure.lockedSeconds > 0) {
        setError(
          `Too many incorrect attempts. Sign-in locked for ${failure.lockedSeconds}s.`
        );
      } else {
        setError('Invalid username or PIN. Contact Admin if you need access.');
      }
      return;
    }

    clearLoginThrottle(cleanUser);
    setUsername('');
    setPin('');
    onSuccess(match);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E63946]/35 bg-gradient-to-b from-[#21131C] via-[#150d15] to-[#100B10] p-6 text-[#f5f2eb] shadow-[0_28px_80px_rgba(0,0,0,0.88)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.2em] text-[#FCA5A5] uppercase">
                  DQR Member Access
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  Sign In to DQR
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close login dialog"
                className="rounded-lg p-1.5 text-[#D4D4D8] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-medium text-[#D4D4D8]"
                >
                  Username
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FCA5A5]/75" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter your username"
                    className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#D4D4D8]/40 focus:border-[#E63946] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-pin"
                  className="block text-xs font-medium text-[#D4D4D8]"
                >
                  4–9 Digit PIN
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FCA5A5]/75" />
                  <input
                    id="login-pin"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={9}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 9));
                      if (error) setError('');
                    }}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] py-2.5 pl-10 pr-11 font-mono text-sm tracking-widest text-white placeholder-[#D4D4D8]/40 focus:border-[#E63946] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D4D4D8]/70 hover:text-white cursor-pointer"
                  >
                    {showPin ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-[#E63946]/45 bg-[#E63946]/15 px-3 py-2 text-xs text-[#FCA5A5]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="sheen-hover flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#be123c] via-[#E63946] to-[#f43f5e] py-3 text-sm font-bold text-white shadow-[0_10px_28px_rgba(230,57,70,0.34)] transition-transform hover:-translate-y-0.5 disabled:opacity-70 cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>{verifying ? 'Verifying...' : 'Sign In'}</span>
              </button>
            </form>

            {/* No Public Signup Notice + WhatsApp Contact */}
            <div className="mt-6 border-t border-white/10 pt-5">
              <WhatsAppContactBox compact />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
