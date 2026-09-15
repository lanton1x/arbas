'use client';
import { useEffect, useState, useCallback } from 'react';
import { request, gql } from 'graphql-request';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { AuditEvent } from '@/lib/graphql/types/auditEventType';

export default function AuditTrailPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filters, setFilters] = useState({
    entityId: '',
    entityType: '',
    eventType: '',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);

    const graphqlHost = process.env.NEXT_PUBLIC_GRAPHQL_HOST || 'http://localhost:3000';
    const endpoint = `${graphqlHost}/api/graphql`;

    const SECURITY_EVENTS_QUERY = gql`
      query SecurityEvents($filter: SecurityEventFilterInput, $pagination: PaginationInput) {
        securityEvents(filter: $filter, pagination: $pagination) {
          events {
            id
            entityId
            entityType
            eventType
            timestamp
            ip
            metadata
          }
          totalCount
        }
      }
    `;

    try {
      const data = await request(endpoint, SECURITY_EVENTS_QUERY, {
        filter: {
          entityId: filters.entityId || undefined,
          entityType: filters.entityType || undefined,
          eventType: filters.eventType || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        },
        pagination: { offset: 0, limit: 50 },
      });
      setEvents(data.securityEvents.events);
    } catch (err) {
      console.error('Error fetching security events:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Entity ID"
              value={filters.entityId}
              onChange={(e) => setFilters({ ...filters, entityId: e.target.value })}
            />
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Entity Type (user, org, system)"
              value={filters.entityType}
              onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
            />
            <input
              className="border rounded px-2 py-1 w-full"
              placeholder="Event Type"
              value={filters.eventType}
              onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
            />
            <input
              className="border rounded px-2 py-1 w-full"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            />
            <input
              className="border rounded px-2 py-1 w-full"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            />
          </div>
          <Button onClick={fetchEvents} disabled={loading}>
            {loading ? 'Loading...' : 'Apply Filters'}
          </Button>

          <div className="mt-6 space-y-4">
            {events.map((event) => (
              <Card key={event.id}>
                <CardHeader>
                  <CardTitle>{event.eventType}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>
                    <strong>Entity:</strong> {event.entityId} ({event.entityType})
                  </p>
                  <p>
                    <strong>Timestamp:</strong> {format(new Date(event.timestamp), 'PPpp')}
                  </p>
                  <p>
                    <strong>IP:</strong> {event.ip}
                  </p>
                  <pre className="bg-gray-100 p-2 rounded text-sm overflow-x-auto">
                    {JSON.stringify(event.metadata, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
