'use client';
import { useEffect, useState } from 'react';

export type Organization = {
  id: string;
  name: string;
  domain: string;
};

export default function OrganizationPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  useEffect(() => {
    // Fetch organizations for the logged-in user (Admin or SuperAdmin)
    fetch('/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `query MyOrganizations { organizations { id name domain } }`,
      }),
    })
      .then(res => res.json())
      .then(data => setOrganizations(data.data.organizations || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-3xl font-bold mb-4">Organization Management</h1>
      <ul className="w-full max-w-xl">
        {organizations.map(org => (
          <li key={org.id} className="mb-4 p-4 bg-white rounded shadow">
            <div className="font-bold">{org.name}</div>
            <div className="text-sm text-gray-600">{org.domain}</div>
            {/* Add buttons for admin actions here */}
          </li>
        ))}
      </ul>
    </div>
  );
}