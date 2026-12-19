import QRCode from 'qrcode';

import { API_ERROR_CODE, errorJson, failureJson } from '../apiResponse';
import { CheckoutError, getCheckoutView, type DataCheckout } from './checkoutService';

/** Maps CheckoutError onto the RESPONSE.md error envelope; anything else is a 500. */
export const getCheckoutErrorJson = (error: unknown) => {
  if (error instanceof CheckoutError) return errorJson(API_ERROR_CODE[error.code], error.message);
  return failureJson(error);
};

/**
 * Payer-facing view: checkout + the QR as an SVG data URL. The QR is drawn on
 * the server so the browser bundle does not carry a QR library; it is shown
 * through <img src>, never injected as HTML.
 */
export const getCheckoutPayload = async (checkout: DataCheckout, withQr: boolean) => {
  const view = await getCheckoutView(checkout);
  let qrDataUrl: string | null = null;
  if (withQr && view.qrisPayload) {
    const svg = await QRCode.toString(view.qrisPayload, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, width: 280 });
    qrDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
  return {
    checkout: view.checkout,
    merchantName: view.merchantName,
    qrDataUrl,
    qrisConfigured: Boolean(view.qrisPayload) || view.checkout.status === 'paid',
  };
};
