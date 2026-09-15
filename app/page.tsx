'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from "next/link";
import { useSession } from '@/lib/hooks/useSession';
import { useAuth } from '@/lib/hooks/useAuth';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Shield, Settings, BarChart3 } from "lucide-react";
import { runCreateIndexes, runReIndex, getRecentAuditEvents } from './actions';
import { showToast } from '@/lib/utils/toastHelper';
import { format } from 'date-fns';
import { AuditEvent } from '@/lib/graphql/types/auditEventType';

export default function Dashboard() {
  const router = useRouter();
  const { session, loading } = useSession();
  const { logoutUser } = useAuth();
  const user = session?.user;

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [recentEvents, setRecentEvents] = useState<AuditEvent[]>([]);

  async function handleConfirmLogout() {
    await logoutUser();
  }

  useEffect(() => {
    async function fetchEvents() {
      if (user?.isSuperAdmin) {
        try {
          const events: AuditEvent[] = await getRecentAuditEvents(5);
          if (events.length === 0) {
            showToast('info', {
              title: 'No Audit Events',
              description: 'No recent audit trail records found yet',
            });
          } else {
            showToast('success', {
              title: 'Audit Events Loaded',
              description: `Fetched ${events.length} recent events`,
            });
          }
          setRecentEvents(events);
        } catch (err) {
          showToast('error', {
            title: 'Audit Fetch Failed',
            description: err instanceof Error ? err.message : 'Unexpected error',
          });
        }
      }
    }
    if (user) fetchEvents();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span>Loading session...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">RBAS Management</h1>
            </div>
            <Button variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Dashboard cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">No users registered yet</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Organizations</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">No organizations created</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">No active sessions</p>
              </CardContent>
            </Card>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common management tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Link href="/users">
                  <Button className="w-full justify-start bg-transparent" variant="outline">
                    <Users className="h-4 w-4 mr-2" />
                    Manage Users
                  </Button>
                </Link>
                <Link href="/organization">
                  <Button className="w-full justify-start bg-transparent" variant="outline">
                    <Shield className="h-4 w-4 mr-2" />
                    Manage Organizations
                  </Button>
                </Link>
                <Link href="/roles">
                  <Button className="w-full justify-start bg-transparent" variant="outline">
                    <Settings className="h-4 w-4 mr-2" />
                    Manage Roles & Permissions
                  </Button>
                </Link>
                <Link href="/audit-trail">
                  <Button className="w-full justify-start bg-transparent" variant="outline">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Audit Trail Analysis
                  </Button>
                </Link>
                <Link href="/change-password">
                  <Button className="w-full justify-start bg-transparent" variant="outline">
                    <Settings className="h-4 w-4 mr-2" />
                    Password Change
                  </Button>
                </Link>
                <Button
                  className="w-full justify-start bg-transparent"
                  variant="outline"
                  onClick={async () => {
                    try {
                      const res = await runCreateIndexes();
                      showToast('success', {
                        title: 'Indexes Created',
                        description: res.message ?? 'Database indexes created successfully',
                      });
                    } catch (err: unknown) {
                      showToast('error', {
                        title: 'Index creation failed',
                        description: err instanceof Error ? err.message : 'Unexpected error',
                      });
                    }
                  }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Create DB Indexes
                </Button>
                <Button
                  className="w-full justify-start bg-transparent"
                  variant="outline"
                  onClick={async () => {
                    try {
                      const res = await runReIndex();
                      showToast('success', {
                        title: 'Reindex Completed',
                        description: res.message ?? 'Database tables reindexed successfully',
                      });
                    } catch (err: unknown) {
                      showToast('error', {
                        title: 'Reindex failed',
                        description: err instanceof Error ? err.message : 'Unexpected error',
                      });
                    }
                  }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Reindex DB Tables
                </Button>
                <Button
                  className="w-full justify-start bg-transparent"
                  variant="outline"
                  onClick={() => setShowLogoutModal(true)}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Log out
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>GraphQL API</CardTitle>
                <CardDescription>Access the GraphQL playground and documentation</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/api/graphql">
                  <Button className="w-full">Open GraphQL Playground</Button>
                </Link>
                <p className="text-sm text-muted-foreground mt-2">
                  Endpoint: <code className="bg-gray-100 px-1 rounded">/api/graphql</code>
                </p>
              </CardContent>
            </Card>
          </div>
          {/* Recent audit events */}
          <div className="mt-8">
            <Card>
              <CardHeader>
                <CardTitle>Recent Audit Events</CardTitle>
                <CardDescription>Latest system activity</CardDescription>
              </CardHeader>
              <CardContent>
                {recentEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent events</p>
                ) : (
                  <ul className="space-y-2">
                    {recentEvents.map((event) => (
                      <li key={event.id} className="border-b pb-2">
                        <p>
                          <strong>{event.eventType}</strong> — {event.entityType} {event.entityId}
                        </p>
                        <p className="text-sm text-gray-500">
                          {format(new Date(event.timestamp), 'PPpp')}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter>
                <Link href="/audit-trail">
                  <Button variant="outline">View Full Audit Trail</Button>
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>

        {/* Logout modal */}
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Confirm Logout</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700">
                  When logging out, and for security reasons, please make sure to close your browser or session tab!
                </p>
              </CardContent>
              <CardFooter className="justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowLogoutModal(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleConfirmLogout}>
                  Confirm
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
