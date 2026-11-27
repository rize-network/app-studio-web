import { useState } from 'react';

export function useSignIn(onSubmit: () => Promise<void>) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (pending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await onSubmit();
      setPassword('');
    } catch {
      setError('Sign-in failed. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return { email, setEmail, password, setPassword, pending, error, submit };
}
