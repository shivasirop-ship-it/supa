import {
  isSupabaseConfigured,
  loadStoreValueFromSupabase,
  saveStoreToSupabase,
  supabase,
} from '../lib/supabase';
import { LiveQuizProjectorSnapshot } from './liveQuizProjector';

export const ACTIVE_LIVE_SESSION_KEY = 'dqr_active_live_session';
export const LIVE_PARTY_SNAPSHOT_KEY = 'dqr_live_party_snapshot';
export const PARTY_HEARTBEAT_TIMEOUT_MS = 6 * 60 * 60 * 1000; // 6 hours active window

export interface LivePartySession {
  partyCode: string;
  quizId: string;
  quizName: string;
  hostStartedAt: number;
  lastHeartbeat: number;
  active: boolean;
  audienceCount?: number;
  endedAt?: number;
}

/**
 * Strips all hidden answers, correct option indices, and private host information
 * from the snapshot before broadcasting to audience members over the network.
 */
export function getSanitizedAudienceSnapshot(
  snapshot: LiveQuizProjectorSnapshot
): LiveQuizProjectorSnapshot {
  const isRevealed = Boolean(snapshot.answerRevealed);

  return {
    ...snapshot,
    activeQuestion: snapshot.activeQuestion
      ? {
          ...snapshot.activeQuestion,
          answer: isRevealed ? snapshot.activeQuestion.answer : '',
          correctOptionIndex: isRevealed
            ? snapshot.activeQuestion.correctOptionIndex
            : undefined,
          hints: snapshot.activeQuestion.hints
            ? snapshot.activeQuestion.hints.slice(
                0,
                Math.max(1, snapshot.revealedHintCount || 1)
              )
            : undefined,
        }
      : null,
    tieBreaker: snapshot.tieBreaker
      ? {
          ...snapshot.tieBreaker,
          answer: snapshot.tieBreaker.answerRevealed
            ? snapshot.tieBreaker.answer
            : undefined,
        }
      : null,
  };
}

/**
 * Publishes or updates the active live party session in Supabase dqr_app_store.
 */
export async function publishLivePartySession(
  session: LivePartySession
): Promise<boolean> {
  return saveStoreToSupabase(ACTIVE_LIVE_SESSION_KEY, session, true);
}

/**
 * Publishes the latest sanitized snapshot to Supabase dqr_app_store for initial joiners.
 */
export async function publishLivePartySnapshot(
  sanitizedSnapshot: LiveQuizProjectorSnapshot
): Promise<boolean> {
  return saveStoreToSupabase(LIVE_PARTY_SNAPSHOT_KEY, sanitizedSnapshot, true);
}

/**
 * Fetches the active live party session from Supabase dqr_app_store.
 */
export async function fetchLivePartySession(): Promise<LivePartySession | null> {
  return loadStoreValueFromSupabase<LivePartySession>(ACTIVE_LIVE_SESSION_KEY);
}

/**
 * Fetches the latest published sanitized snapshot from Supabase dqr_app_store.
 */
export async function fetchLivePartySnapshot(): Promise<LiveQuizProjectorSnapshot | null> {
  return loadStoreValueFromSupabase<LiveQuizProjectorSnapshot>(
    LIVE_PARTY_SNAPSHOT_KEY
  );
}

/**
 * Validates whether the 6-digit party code entered by an audience member matches an active session.
 */
export async function validatePartyCode(
  enteredCode: string
): Promise<{
  valid: boolean;
  error?: string;
  session?: LivePartySession;
  initialSnapshot?: LiveQuizProjectorSnapshot | null;
}> {
  const clean = enteredCode.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(clean)) {
    return {
      valid: false,
      error: 'Party code must be a 6-digit number (e.g. 749102).',
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      valid: false,
      error: 'Live cloud sync is not configured yet. Please check Supabase settings.',
    };
  }

  const session = await fetchLivePartySession();
  if (!session) {
    return {
      valid: false,
      error:
        'No live quiz session is currently running. Please ask the host to start the show.',
    };
  }

  if (session.partyCode.trim() !== clean) {
    return {
      valid: false,
      error: `Invalid Party Code "${clean}". Please verify the 6-digit code shown on the host's screen.`,
    };
  }

  if (!session.active) {
    return {
      valid: false,
      error: 'This live session has already ended.',
    };
  }

  const now = Date.now();
  const sessionAge = now - (session.hostStartedAt || session.lastHeartbeat || 0);
  if (sessionAge > PARTY_HEARTBEAT_TIMEOUT_MS) {
    return {
      valid: false,
      error: 'This live session has expired. Please ask the host to start a new show.',
    };
  }

  const initialSnapshot = await fetchLivePartySnapshot();

  return {
    valid: true,
    session,
    initialSnapshot,
  };
}

/**
 * Marks the live party session as ended and expired.
 */
export async function endLivePartySession(partyCode: string): Promise<boolean> {
  return saveStoreToSupabase(
    ACTIVE_LIVE_SESSION_KEY,
    {
      partyCode,
      active: false,
      endedAt: Date.now(),
      lastHeartbeat: 0,
    },
    true
  );
}
