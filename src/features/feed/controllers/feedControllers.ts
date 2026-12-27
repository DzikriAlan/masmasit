import { useQuery } from '@tanstack/react-query';

import { unwrapApiResponse } from '@/shared/lib/apiResponse';

import { useFeedStates } from '../states/feedStates';
import { getEcosystem, getFeed, getFeedCourses, getFeedEvents } from '../services/feedServices';

export const useFeedControllers = () => {
  const { payloadGetFeed, setGetFeed } = useFeedStates();

  const fetchFeed = useQuery({
    queryKey: ['feed', payloadGetFeed],
    queryFn: async () => unwrapApiResponse(await getFeed(payloadGetFeed)) ?? [],
  });

  return { fetchFeed, payloadGetFeed, setGetFeed };
};

/** Homepage strips: its own small, fixed-size activity query plus carousels. */
export const useFeedHomeControllers = () => {
  const fetchFeedHome = useQuery({
    queryKey: ['feedHome'],
    queryFn: async () => unwrapApiResponse(await getFeed({ limit: 12 })) ?? [],
  });

  const fetchFeedCourses = useQuery({
    queryKey: ['feedCourses'],
    queryFn: async () => unwrapApiResponse(await getFeedCourses()) ?? [],
  });

  const fetchFeedEvents = useQuery({
    queryKey: ['feedEvents'],
    queryFn: async () => unwrapApiResponse(await getFeedEvents()) ?? [],
  });

  return { fetchFeedHome, fetchFeedCourses, fetchFeedEvents };
};

/** Landing page Ekosistem and Aktivitas terkini: real counts and rows, refreshed every 2 minutes at most. */
export const useEcosystemController = () =>
  useQuery({
    queryKey: ['ecosystem'],
    queryFn: async () => unwrapApiResponse(await getEcosystem()),
    staleTime: 120_000,
  });
