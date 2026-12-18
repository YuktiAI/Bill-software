import { useState, useEffect } from 'react';

const PIN_KEY = 'catering_ownerPin';
const PIN_INIT_KEY = 'catering_ownerPin_init';
const UNLOCK_KEY = 'catering_ownerUnlocked';
export const DEFAULT_OWNER_PIN = '1234';
const listeners = new Set();

function notify() {
  const state = getOwnerLockState();
  listeners.forEach((fn) => fn(state));
}

export function getOwnerPin() {
  try {
    if (!localStorage.getItem(PIN_INIT_KEY)) {
      localStorage.setItem(PIN_KEY, DEFAULT_OWNER_PIN);
      localStorage.setItem(PIN_INIT_KEY, '1');
      return DEFAULT_OWNER_PIN;
    }
    return localStorage.getItem(PIN_KEY) || '';
  } catch {
    return DEFAULT_OWNER_PIN;
  }
}

export function hasOwnerPin() {
  return getOwnerPin().length >= 4;
}

export function isOwnerUnlocked() {
  if (!hasOwnerPin()) return true;
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export function getOwnerLockState() {
  const hasPin = hasOwnerPin();
  return { hasPin, unlocked: !hasPin || isOwnerUnlocked() };
}

export function verifyAndUnlockOwner(pin) {
  const saved = getOwnerPin();
  if (!saved || String(pin).trim() === saved) {
    try {
      sessionStorage.setItem(UNLOCK_KEY, '1');
    } catch {
      /* ignore */
    }
    notify();
    return true;
  }
  return false;
}

export function lockOwnerSession() {
  try {
    sessionStorage.removeItem(UNLOCK_KEY);
  } catch {
    /* ignore */
  }
  notify();
}

export function saveOwnerPin(newPin) {
  const clean = String(newPin || '').trim();
  try {
    if (!clean) {
      localStorage.removeItem(PIN_KEY);
      sessionStorage.removeItem(UNLOCK_KEY);
    } else {
      localStorage.setItem(PIN_KEY, clean);
      sessionStorage.setItem(UNLOCK_KEY, '1');
    }
  } catch {
    /* ignore */
  }
  notify();
}

export function useOwnerLock() {
  const [state, setState] = useState(getOwnerLockState);
  useEffect(() => {
    const fn = (next) => setState(next);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return state;
}

export const OWNER_LOCKED_VIEWS = ['expenses', 'purchases', 'cashbook', 'reports'];
