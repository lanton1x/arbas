'use client';

export default function AccessDeniedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Access Denied</h2>
        <p className="text-lg text-gray-700 mb-8 text-center">
          Access Denied - Restricted resource. Please contact your organization`&apos;`s Administrator.
        </p>
      </div>
    </div>
  );
}