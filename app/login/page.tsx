'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import QRCode from 'react-qr-code';
import { GraphQLClient } from 'graphql-request';
import { showToast } from '@/lib/utils/toastHelper';

type AuthResponse = {
  token: string | null;
  refreshToken: string | null;
  requires2FA: boolean;
  requiresPasswordChange: boolean;
  otpauthUri?: string | null;
  user: {
    id: string;
    email: string;
    isSuperAdmin: boolean;
    is2FAEnabled: boolean;
    mustChangePassword: boolean;
    accessibleOrganizations?: { id: string; name: string }[];
  };
};

const loginFormSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const totpFormSchema = z.object({
  totp: z.string().min(6).max(6),
});

export default function LoginPage() {
  const router = useRouter();
  const [showTotpForm, setShowTotpForm] = useState(false);
  const [totpUri, setTotpUri] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const graphqlHost = process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000';
  const graphqlClient = new GraphQLClient(`${graphqlHost}/api/graphql`);

  const loginForm = useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const totpForm = useForm<z.infer<typeof totpFormSchema>>({
    resolver: zodResolver(totpFormSchema),
    defaultValues: { totp: '' },
  });

  async function handleLoginSubmit(values: z.infer<typeof loginFormSchema>) {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast('error', {
          title: 'Login error',
          description: data.error || 'Invalid credentials',
        });
        return;
      }

      // --- Handle password reset requirement  ---
      if (data.requiresPasswordChange) {
        showToast('info', {
          title: 'Password reset required',
          description: 'Please change your password before continuing.',
        });
        router.push('/change-password');
        return;
      }

      // --- Handle 2FA requirement ---
      if (data.requires2FA) {
        setShowTotpForm(true);
        setTotpUri(data.otpauthUri ?? '');
        showToast('info', {
          title: 'Two-factor authentication',
          description: data.otpauthUri
            ? 'Scan the QR code and enter your 6-digit code.'
            : 'Enter your 6-digit code to   complete login.',
        });
        return;
      }

      // --- Normal login ---
      showToast('success', {
        title: 'Login successful',
        description: `Welcome back, ${data.user.email}`,
      });

      router.push('/');
    } catch (err: unknown) {
      showToast('error', {
        title: 'Login error',
        description: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleTotpSubmit(values: z.infer<typeof totpFormSchema>) {
    setIsLoading(true);
    try {
      const mutation = `
        mutation Verify2FA($totp: String!) {
          verify2FA(totp: $totp) {
            token
            refreshToken
            user { id email mustChangePassword is2FAEnabled isSuperAdmin accessibleOrganizations { id name } }
            requires2FA
            requiresPasswordChange
          }
        }
      `;
      const { verify2FA }: { verify2FA: AuthResponse } = await graphqlClient.request(mutation, values);

      if (verify2FA.token && verify2FA.refreshToken) {
        localStorage.setItem('token', verify2FA.token);
        localStorage.setItem('refreshToken', verify2FA.refreshToken);
      }

      showToast('success', {
        title: '2FA verified',
        description: 'Login successful',
      });
      setShowTotpForm(false);
      setTotpUri('');
      loginForm.reset();
      totpForm.reset();

      if (verify2FA.user.mustChangePassword) {
        router.push('/change-password');
      } else {
        router.push('/');
      }
    } catch (err: unknown) {
      showToast('error', {
        title: 'Verification error',
        description: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">
            {showTotpForm ? 'Two-factor authentication' : 'Welcome back'}
          </h1>
          <p className="text-sm text-gray-600">
            {showTotpForm
              ? 'Secure your account by verifying your identity.'
              : 'Sign in to continue to your dashboard.'}
          </p>
        </div>

        {showTotpForm ? (
          <div className="space-y-6">
            {totpUri && (
              <div className="flex flex-col items-center space-y-3">
                <p className="text-sm text-gray-600">Scan the QR code with your authenticator app:</p>
                <div className="p-4 bg-gray-100 rounded-lg shadow-inner">
                  <QRCode value={totpUri} size={180} />
                </div>
              </div>
            )}

            <form
              onSubmit={totpForm.handleSubmit(handleTotpSubmit)}
              className="space-y-4"
              aria-label="Two-factor verification form"
            >
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="totp">
                  Verification code
                </label>
                <input
                  id="totp"
                  type="text"
                  placeholder="Enter your 6-digit code"
                  {...totpForm.register('totp')}
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-invalid={!!totpForm.formState.errors.totp}
                />
                {totpForm.formState.errors.totp && (
                  <p className="text-sm text-red-600 mt-1">
                    {totpForm.formState.errors.totp.message}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition"
              >
                {isLoading ? 'Verifying…' : 'Verify code'}
              </button>
            </form>
          </div>
        ) : (
          <form
            onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
            className="space-y-4"
            autoComplete="off"
            aria-label="Login form"
          >
            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="johndoe@example.com"
                autoComplete="new-email"
                {...loginForm.register('email')}
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-invalid={!!loginForm.formState.errors.email}
              />
              {loginForm.formState.errors.email && (
                <p className="text-sm text-red-600 mt-1">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                {...loginForm.register('password')}
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-invalid={!!loginForm.formState.errors.password}
              />
              {loginForm.formState.errors.password && (
                <p className="text-sm text-red-600 mt-1">
                  {loginForm.formState.errors.password.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition"
            >
              {isLoading ? 'Logging in…' : 'Log in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
