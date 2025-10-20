'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import QRCode from 'react-qr-code';
import { toast } from 'sonner';
import { GraphQLClient } from 'graphql-request';
import { saveTOTPSecret } from './actions';

type LoginResponse = {
  login: {
    token: string;
    refreshToken: string;
    user: {
      email: string;
      isSuperAdmin: boolean;
      is2FAEnabled: boolean;
      mustChangePassword: boolean;
    };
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
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const graphqlHost = process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3002';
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
    setEmail(values.email);

    try {
      const loginMutation = `
        mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            token
            refreshToken
            user {
              email
              isSuperadmin
              is2faEnabled
              mustChangePassword
            }
          }
        }
      `;
      const response: LoginResponse = await graphqlClient.request(loginMutation, values);
      const { login } = response;

      if (login.user.isSuperAdmin && !login.user.is2FAEnabled) {
        const { totpUri } = await saveTOTPSecret(values.email);
        setTotpUri(totpUri);
        setShowTotpForm(true);
        toast('2FA required', {
          description: 'Scan the QR code to set up two-factor authentication.',
        });
      } else {
        const result = await signIn('credentials', {
          redirect: false,
          ...values,
        });

        if (result?.error) {
          toast.error('Login Failed', { description: result.error });
        } else {
          toast.success('Login Successful');
          // ✅ Enforce password/2FA flow
          if (login.user.mustChangePassword) {
            router.push('/change-password');
          } else if (!login.user.is2FAEnabled) {
            router.push('/setup-2fa');
          } else {
            router.push('/');
          }
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      toast.error('Login Error', {
        description: error.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleTotpSubmit(values: z.infer<typeof totpFormSchema>) {
    setIsLoading(true);

    try {
      const result = await signIn('credentials', {
        redirect: false,
        email,
        totp: values.totp,
      });

      if (result?.error) {
        toast.error('TOTP Validation Failed', { description: result.error });
      } else {
        toast.success('Login Successful');
        router.push('/');
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      toast.error('TOTP Error', {
        description: error.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-center mb-4">
          {showTotpForm ? '2FA Required' : 'Welcome'}
        </h2>

        {showTotpForm ? (
          <div className="flex flex-col items-center space-y-4">
            <p className="text-sm text-center">
              Scan the QR code with your authenticator app.
            </p>
            <div className="p-4 bg-white rounded-lg shadow-inner">
              <QRCode value={totpUri} size={200} />
            </div>
            <form
              onSubmit={totpForm.handleSubmit(handleTotpSubmit)}
              className="space-y-4 w-full"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Verification Code
                </label>
                <input
                  type="text"
                  placeholder="Enter your 6-digit code"
                  {...totpForm.register('totp')}
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                {isLoading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          </div>
        ) : (
          <form
            onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                placeholder="johndoe@example.com"
                {...loginForm.register('email')}
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {loginForm.formState.errors.email && (
                <p className="text-sm text-red-600 mt-1">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                {...loginForm.register('password')}
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              {isLoading ? 'Logging in...' : 'Log in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
