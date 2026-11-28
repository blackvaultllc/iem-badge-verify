import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';

/**
 * Real scannable codes for a badge.
 *
 * - Main QR encodes the full verify URL (phone cameras open the profile).
 * - Sub QR encodes the tracked route /s/<serial>: it lands on the same
 *   verification page, but the scan is logged first (time, badge, rough
 *   location from IP, device — data only, no names).
 * - Barcode (Code 128, the grocery-store kind) encodes the badge serial —
 *   a short code a handheld scanner can read, looked up the same way.
 *
 * Company badges only (see COMPANY_SERIALS in config.ts), by the owner's
 * order of 2026-11-28; other companies' badges keep the placeholder.
 */
export default function BadgeCodes({
  serial,
  verifyUrl,
  trackedUrl,
}: {
  serial: string;
  verifyUrl: string;
  trackedUrl: string;
}) {
  const [qrSrc, setQrSrc] = useState<string>('');
  const [subQrSrc, setSubQrSrc] = useState<string>('');
  const barcodeRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let cancelled = false;
    const opts = {
      margin: 1,
      width: 220,
      color: { dark: '#111111', light: '#ffffff' },
    };
    QRCode.toDataURL(verifyUrl, opts)
      .then((url) => {
        if (!cancelled) setQrSrc(url);
      })
      .catch(() => {
        if (!cancelled) setQrSrc('');
      });
    QRCode.toDataURL(trackedUrl, opts)
      .then((url) => {
        if (!cancelled) setSubQrSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSubQrSrc('');
      });
    return () => {
      cancelled = true;
    };
  }, [verifyUrl, trackedUrl]);

  useEffect(() => {
    if (barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, serial, {
          format: 'CODE128',
          displayValue: true,
          fontSize: 14,
          margin: 4,
          height: 44,
          background: '#ffffff',
          lineColor: '#111111',
        });
      } catch {
        /* serial always encodes in CODE128; a failure leaves the QR path */
      }
    }
  }, [serial]);

  return (
    <div className="badge-codes">
      <div className="badge-codes-row">
        <div className="badge-codes-cell">
          {qrSrc && (
            <img
              className="badge-codes-qr"
              src={qrSrc}
              alt={`QR code — scan to verify badge ${serial}`}
            />
          )}
          <div className="badge-codes-caption">Scan to verify</div>
        </div>
        <div className="badge-codes-cell">
          {subQrSrc && (
            <img
              className="badge-codes-qr"
              src={subQrSrc}
              alt={`Second QR code — company page for badge ${serial}`}
            />
          )}
          <div className="badge-codes-caption">Company page</div>
        </div>
      </div>
      <svg className="badge-codes-barcode" ref={barcodeRef} role="img" aria-label={`Barcode for badge serial ${serial}`} />
      <div className="badge-codes-caption">Or scan the code · {serial}</div>
    </div>
  );
}
