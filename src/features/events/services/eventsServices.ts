import { supabase } from '@/shared/lib/supabase';
import { toApiResponse } from '@/shared/lib/apiResponse';

import type {
  DataEvents,
  DataEventsAttendee,
  DataEventsDetail,
  DataEventsMyRsvp,
  DataEventsRegions,
  PayloadUpdateEvents,
  PayloadPostEvents,
  PayloadPostEventsRsvp,
  PayloadPostEventsPackages,
  DataEventsPackage,
} from '../types/eventsTypes';

export const getEvents = async () => {
  return toApiResponse<DataEvents[]>(
    supabase
      .from('events')
      .select('*, regions(name), event_rsvps(id, user_id)')
      .order('event_date', { ascending: true }),
    'Events retrieved successfully'
  );
};

export const getEventsRegions = async () => {
  return toApiResponse<DataEventsRegions[]>(
    supabase.from('regions').select('id, name').order('name'),
    'Regions retrieved successfully'
  );
};

export const getEventsSettings = async () => {
  return toApiResponse<{ goakal_events_url: string | null }>(
    supabase.from('app_settings').select('goakal_events_url').maybeSingle(),
    'Event settings retrieved successfully'
  );
};

export const postEvents = async (payload: PayloadPostEvents) => {
  return toApiResponse<{ id: string }>(
    supabase.from('events').insert(payload).select('id').single(),
    'Event created successfully'
  );
};

/** Ticket packages of a gathering; written by the organiser (migration 043 RLS). */
export const postEventsPackages = async (payload: PayloadPostEventsPackages[]) => {
  return toApiResponse<null>(supabase.from('event_ticket_packages').insert(payload), 'Packages created successfully');
};

/** Packages with seats taken. Counts come from an RPC because RSVPs are private. */
export const getEventsPackages = async (eventId: string) => {
  const [packages, availability] = await Promise.all([
    supabase
      .from('event_ticket_packages')
      .select('id, event_id, name, description, price, quota, sort_order')
      .eq('event_id', eventId)
      .order('sort_order')
      .order('price'),
    supabase.rpc('get_event_package_availability', { p_event_id: eventId }),
  ]);
  const taken = new Map(((availability.data ?? []) as { package_id: string; taken: number }[]).map((r) => [r.package_id, r.taken]));
  return toApiResponse<DataEventsPackage[]>(
    Promise.resolve({
      data: packages.data ? packages.data.map((p) => ({ ...p, taken: taken.get(p.id) ?? 0 })) : null,
      error: packages.error ?? availability.error,
    }),
    'Packages retrieved successfully'
  );
};

/**
 * RSVP goes through `create_event_rsvp`, which locks the event row and checks
 * remaining capacity before inserting. The old direct insert let concurrent
 * RSVPs overshoot `max_capacity`.
 */
export const postEventsRsvp = async (payload: PayloadPostEventsRsvp) => {
  return toApiResponse<string>(
    payload.package_id
      ? supabase.rpc('create_event_rsvp_package', { p_event_id: payload.event_id, p_package_id: payload.package_id })
      : supabase.rpc('create_event_rsvp', { p_event_id: payload.event_id }),
    'RSVP created successfully'
  );
};

export const getEventsDetail = async (id: string) => {
  return toApiResponse<DataEventsDetail>(
    supabase
      .from('events')
      .select('*, regions(name), event_rsvps(id, user_id)')
      .eq('id', id)
      .maybeSingle(),
    'Event retrieved successfully'
  );
};

export const getEventsMyRsvp = async (eventId: string, userId: string) => {
  return toApiResponse<DataEventsMyRsvp>(
    supabase
      .from('event_rsvps')
      .select('id, payment_status, payment_note, package_id')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .maybeSingle(),
    'RSVP retrieved successfully'
  );
};

/**
 * Organiser edit. approval_status is deliberately not part of the payload —
 * the 028 guard owns it. `.select('id')` turns an RLS no-op into an error.
 */
export const updateEvents = async (id: string, payload: PayloadUpdateEvents) => {
  return toApiResponse<{ id: string }>(
    supabase.from('events').update(payload).eq('id', id).select('id').single(),
    'Event updated successfully'
  );
};

/** Cancelling fires trg_notify_event_cancelled, which notifies every RSVP. */
export const patchEventsStatus = async (id: string, status: 'active' | 'cancelled') => {
  return toApiResponse<{ id: string }>(
    supabase.from('events').update({ status }).eq('id', id).select('id').single(),
    'Event status updated successfully'
  );
};

/** Organiser-only RPC: name, email and payment status of every RSVP. */
export const getEventsAttendees = async (eventId: string) => {
  return toApiResponse<DataEventsAttendee[]>(
    supabase.rpc('get_event_attendees', { p_event_id: eventId }),
    'Attendees retrieved successfully'
  );
};
