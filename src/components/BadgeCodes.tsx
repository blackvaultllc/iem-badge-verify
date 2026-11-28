import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';

/**
 * Real scannable codes for a badge.
 *
 * - QR code encodes the full verify URL (phone cameras open the profile).
 * - Barcode (Code 128, the grocery-store kind) encodes the badge serial —
 *   a short code a handheld scanner can read, looked up the same way.
 *
 * Built for the owner's badge first (SSS-000-001), by his order — other
 * badges keep the placeholder until he approves sharing the pattern.
 */
export default function BadgeCodes({
  serial,
  verifyUrl,
}: {
  serial: string;
  verifyUrl: string;
}) {
  const [qrSrc, setQrSrc] = useState<string>('');
  const barcodeRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 220,
      color: { dark: '#111111', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrSrc(url);
      })
      .catch(() => {
        if (!cancelled) setQrSrc('');
      });
    return () => {
      cancelled = true;
    };
  }, [verifyUrl]);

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
      {qrSrc && (
        <img
          className="badge-codes-qr"
          src={qrSrc}
          alt={`QR code — scan to verify badge ${serial}`}
        />
      )}
      <div className="badge-codes-caption">Scan to verify</div>
      <svg className="badge-codes-barcode" ref={barcodeRef} role="img" aria-label={`Barcode for badge serial ${serial}`} />
      <div className="badge-codes-caption">Or scan the code · {serial}</div>
    </div>
  );
}
