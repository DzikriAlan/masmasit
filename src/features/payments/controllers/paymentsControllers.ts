import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { unwrapApiResponse } from '@/shared/lib/apiResponse';

import {
  getPaymentsCheckout,
  getPaymentsEarnings,
  getPaymentsFeeSettings,
  postPaymentsCheckout,
  postPaymentsCheckoutReport,
  updatePaymentsConfirmation,
} from '../services/paymentsServices';
import type {
  PayloadPatchPaymentsConfirmation,
  PayloadPostPaymentsCheckout,
  PayloadPostPaymentsCheckoutReport,
  PaymentsFeeModule,
} from '../types/paymentsTypes';

export const usePaymentsControllers = () => {
  const queryClient = useQueryClient();

  const changePaymentsConfirmation = useMutation({
    mutationFn: async (payload: PayloadPatchPaymentsConfirmation) =>
      unwrapApiResponse(await updatePaymentsConfirmation(payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminPayments'] });
    },
  });

  const storePaymentsCheckout = useMutation({
    mutationFn: async (payload: PayloadPostPaymentsCheckout) => unwrapApiResponse(await postPaymentsCheckout(payload)),
  });

  return { changePaymentsConfirmation, storePaymentsCheckout };
};

/**
 * One QRIS checkout. While the admin has not decided yet (reported), it is
 * re-read every 10 s so the payer sees "Lunas" without refreshing.
 */
export const usePaymentsCheckoutControllers = (checkoutId: string) => {
  const queryClient = useQueryClient();

  const fetchPaymentsCheckout = useQuery({
    queryKey: ['paymentsCheckout', checkoutId],
    queryFn: async () => unwrapApiResponse(await getPaymentsCheckout(checkoutId)),
    enabled: Boolean(checkoutId),
    refetchInterval: (query) => (query.state.data?.checkout.status === 'reported' ? 10_000 : false),
    refetchOnWindowFocus: true,
  });

  const storePaymentsCheckoutReport = useMutation({
    mutationFn: async (payload: PayloadPostPaymentsCheckoutReport) =>
      unwrapApiResponse(await postPaymentsCheckoutReport(payload)),
    onSuccess: (data) => {
      queryClient.setQueryData(['paymentsCheckout', checkoutId], data);
      queryClient.invalidateQueries({ queryKey: ['activity'] });
    },
  });

  const storePaymentsCheckout = useMutation({
    mutationFn: async (payload: PayloadPostPaymentsCheckout) => unwrapApiResponse(await postPaymentsCheckout(payload)),
  });

  return { fetchPaymentsCheckout, storePaymentsCheckoutReport, storePaymentsCheckout };
};

/** Paid checkouts the member receives money for (Activity → Earnings). */
export const usePaymentsEarningsControllers = (enabled = true) => {
  const fetchPaymentsEarnings = useQuery({
    queryKey: ['paymentsEarnings'],
    queryFn: async () => unwrapApiResponse(await getPaymentsEarnings()) ?? [],
    enabled,
  });
  return { fetchPaymentsEarnings };
};

/**
 * Whether a module currently charges (Admin → Fee Management, TC-13-03).
 * `active` is true while loading or when the setting cannot be read, so a
 * paid flow is never skipped by accident; it only turns false once the
 * admin has explicitly switched the module's fee off. `module` undefined
 * (e.g. talent bookings, which have no switch) is always active.
 */
export const useFeeActive = (module: PaymentsFeeModule | undefined) => {
  const fetchPaymentsFeeSettings = useQuery({
    queryKey: ['paymentsFeeSettings'],
    queryFn: async () => unwrapApiResponse(await getPaymentsFeeSettings()) ?? null,
    enabled: Boolean(module),
    staleTime: 60_000,
  });

  const settings = fetchPaymentsFeeSettings.data;
  const active = !module || !settings ? true : settings[`${module}_fee_active`] !== false;

  return { active, loading: Boolean(module) && fetchPaymentsFeeSettings.isPending };
};

/** Whether the merchant QRIS is set; until then the old GoAkal link flow stays. */
export const useQrisEnabled = () => {
  const fetchPaymentsFeeSettings = useQuery({
    queryKey: ['paymentsFeeSettings'],
    queryFn: async () => unwrapApiResponse(await getPaymentsFeeSettings()) ?? null,
    staleTime: 60_000,
  });
  return { enabled: Boolean(fetchPaymentsFeeSettings.data?.qris_payload), loading: fetchPaymentsFeeSettings.isPending };
};
