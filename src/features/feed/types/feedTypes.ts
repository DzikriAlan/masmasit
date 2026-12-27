export type FeedKind = 'job' | 'project' | 'build' | 'event';

export interface PayloadGetFeed {
  limit: number;
}

/** One row of public activity, already normalised across source tables. */
export interface DataFeed {
  id: string;
  kind: FeedKind;
  actor: string | null;
  avatarUrl: string | null;
  title: string;
  href: string;
  created_at: string;
}

export interface DataFeedCourses {
  id: string;
  title: string;
  level: string;
  category: string | null;
  created_at: string;
}

export interface DataFeedEvents {
  id: string;
  title: string;
  event_type: string;
  location: string;
  event_date: string;
}

export interface Feed {
  status: string;
  statusTitle: string;
  statusSubtitle: string;
  data: DataFeed[] | null;
}

export type DataEcosystemArea = 'jobs' | 'projects' | 'talents' | 'services' | 'learn' | 'events' | 'spotlight' | 'members';

export interface DataEcosystemItem {
  id: string;
  title: string;
  meta: string | null;
  href: string;
  avatar?: string | null;
  likes?: number;
}

export interface DataEcosystemAuthor {
  name: string;
  avatar: string | null;
  headline: string | null;
}

export interface DataEcosystemActivity extends DataEcosystemItem {
  area: DataEcosystemArea;
  created_at: string;
  author: DataEcosystemAuthor | null;
  excerpt: string | null;
  likes: number;
  images: string[];
  link: string | null;
}

/** Landing page and member home: a count per area, the latest rows, real avatars, and the newest activity. */
export interface DataEcosystem {
  areas: Record<DataEcosystemArea, { count: number; items: DataEcosystemItem[] }>;
  activity: DataEcosystemActivity[];
  /** Real members with a profile photo. */
  avatars: string[];
}
