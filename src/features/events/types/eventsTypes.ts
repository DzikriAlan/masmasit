export interface PayloadPostEvents {
  created_by: string;
  title: string;
  description: string;
  event_type: string;
  location: string;
  event_date: string;
  max_capacity: number;
  is_paid: boolean;
  price: number | null;
  region_id: string;
  event_kind?: 'event' | 'gathering';
  partner_name?: string | null;
  partner_url?: string | null;
}

export interface PayloadPostEventsRsvp {
  event_id: string;
  /** Ticket package of a gathering (migration 043). */
  package_id?: string | null;
}

export interface PayloadPostEventsPackages {
  event_id: string;
  name: string;
  description: string | null;
  price: number;
  quota: number;
  sort_order: number;
}

export interface DataEventsPackage {
  id: string;
  event_id: string;
  name: string;
  description: string | null;
  price: number;
  quota: number;
  sort_order: number;
  /** Seats already taken (get_event_package_availability). */
  taken: number;
}

export interface DataEvents {
  id: string;
  title: string;
  description: string;
  event_type: string;
  location: string;
  event_date: string;
  max_capacity: number;
  is_paid: boolean;
  price: number | null;
  regions: { name: string } | null;
  event_rsvps?: { id: string; user_id: string }[];
  approval_status: string;
  created_by: string | null;
  status?: string;
  event_kind?: 'event' | 'gathering';
  partner_name?: string | null;
  partner_url?: string | null;
}

export interface DataEventsDetail extends DataEvents {
  region_id: string;
}

export interface PayloadUpdateEvents {
  title: string;
  description: string;
  event_type: string;
  location: string;
  event_date: string;
  max_capacity: number;
  is_paid: boolean;
  price: number | null;
  region_id: string;
  partner_name?: string | null;
  partner_url?: string | null;
}

export interface DataEventsAttendee {
  rsvp_id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  rsvp_status: string;
  payment_status: string;
  registered_at: string;
}

export interface DataEventsMyRsvp {
  id: string;
  payment_status: string;
  payment_note: string | null;
  package_id?: string | null;
}

export interface DataEventsRegions {
  id: string;
  name: string;
}

export interface Events {
  status: string;
  statusTitle: string;
  statusSubtitle: string;
  data: DataEvents[] | null;
}
