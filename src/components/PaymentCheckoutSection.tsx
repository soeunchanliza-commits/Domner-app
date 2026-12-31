import React, { useEffect, useState } from "react";
import { Check, Copy, Maximize2, ShieldCheck, X } from "lucide-react";
import type { PaymentMethod } from "../types/domner";
import {
  ABA_MERCHANT_INFO,
  formatCardExpiry,
  formatUsdToKhr,
  formatVisaCardNumber,
} from "../utils/payment";

interface PaymentCheckoutSectionProps {
  method: PaymentMethod;
  onMethodChange: (method: PaymentMethod) => void;
  amountUsd: number;
  referencePreview: string;
  cardholderName: string;
  onCardholderNameChange: (v: string) => void;
  cardNumber: string;
  onCardNumberChange: (v: string) => void;
  expiry: string;
  onExpiryChange: (v: string) => void;
  cvv: string;
  onCvvChange: (v: string) => void;
  errors: Record<string, string>;
  isVerifying?: boolean;
}

export function PaymentCheckoutSection({
  method,
  onMethodChange,
  amountUsd,
  referencePreview,
  cardholderName,
  onCardholderNameChange,
  cardNumber,
  onCardNumberChange,
  expiry,
  onExpiryChange,
  cvv,
  onCvvChange,
  errors,
  isVerifying = false,
}: PaymentCheckoutSectionProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showFullQr, setShowFullQr] = useState(false);

  const khrAmount = formatUsdToKhr(amountUsd);

  useEffect(() => {
    if (method !== "qr" || isVerifying) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [method, isVerifying]);

  const handleCopy = (key: string, value: string) => {
    const clean = value.replace(/\s+/g, "");
    navigator.clipboard?.writeText(clean).catch(() => {
      /* ignore clipboard restrictions */
    });
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="pt-3 border-t border-[#173D2D]/12 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-[0.12em] uppercase text-[#556159]">
          Payment Method
        </span>
        <span className="text-xs text-[#556159] tabular-nums">
          Total:{" "}
          <strong className="text-[#173D2D]">${amountUsd.toFixed(2)}</strong>
          <span className="ml-1.5 text-[11px] text-[#556159]/85">
            (≈ {khrAmount})
          </span>
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Choose payment method"
        className="grid grid-cols-2 gap-2 p-1 bg-[#F7F5F0] border border-[#173D2D]/12 rounded-md"
      >
        <button
          type="button"
          role="tab"
          aria-selected={method === "qr"}
          disabled={isVerifying}
          onClick={() => onMethodChange("qr")}
          className={`h-9 px-3 rounded text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
            method === "qr"
              ? "bg-[#173D2D] text-[#FBF9F5]"
              : "text-[#556159] hover:text-[#173D2D]"
          }`}
        >
          ABA KHQR
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === "visa"}
          disabled={isVerifying}
          onClick={() => onMethodChange("visa")}
          className={`h-9 px-3 rounded text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
            method === "visa"
              ? "bg-[#173D2D] text-[#FBF9F5]"
              : "text-[#556159] hover:text-[#173D2D]"
          }`}
        >
          Visa Card
        </button>
      </div>

      {method === "qr" ? (
        <div className="p-4 bg-[#F7F5F0] border border-[#173D2D]/14 rounded-lg space-y-3.5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            {/* Real ABA KHQR Card Frame */}
            <div className="shrink-0 flex flex-col items-center gap-2">
              <div className="relative w-[212px] aspect-[419/588] rounded-xl overflow-hidden shadow-md border border-[#173D2D]/18 bg-[#0E1E2E]">
                <img
                  src={ABA_MERCHANT_INFO.qrImagePath}
                  alt={`ABA KHQR payment code for ${ABA_MERCHANT_INFO.name}`}
                  className="absolute max-w-none w-[141%] h-auto -left-[20.4%] -top-[44.4%] select-none pointer-events-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFullQr(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#173D2D] hover:underline underline-offset-4 cursor-pointer"
              >
                <Maximize2 size={12} aria-hidden="true" />
                <span>View Full ABA QR</span>
              </button>
            </div>

            {/* Merchant & Account Details */}
            <div className="flex-1 w-full space-y-3 text-xs text-[#556159]">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A1B26]">
                  {ABA_MERCHANT_INFO.bank} · KHQR
                </div>
                <div className="mt-0.5 font-editorial text-lg font-medium text-[#173D2D]">
                  {ABA_MERCHANT_INFO.name}
                </div>
                <p className="mt-0.5 text-[11px] text-[#556159] leading-relaxed">
                  Scan with ABA Mobile, Bakong, or any Cambodian banking app to
                  transfer the exact amount below.
                </p>
              </div>

              {/* Exact Transfer Amount Box */}
              <div className="p-2.5 bg-[#FBF9F5] border border-[#173D2D]/14 rounded-md flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#556159]">
                    Amount to Transfer
                  </span>
                  <span className="text-base font-bold text-[#173D2D] tabular-nums">
                    ${amountUsd.toFixed(2)} USD
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#556159] tabular-nums text-right">
                  ≈ {khrAmount}
                </span>
              </div>

              {/* Copyable Account Numbers */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-md">
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-wider text-[#556159]">
                      ABA USD Account
                    </span>
                    <span className="font-semibold text-[#173D2D] tabular-nums">
                      {ABA_MERCHANT_INFO.usdAccount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("usd", ABA_MERCHANT_INFO.usdAccount)
                    }
                    className="h-7 px-2.5 inline-flex items-center gap-1 rounded border border-[#173D2D]/18 bg-[#F7F5F0] text-[11px] font-semibold text-[#173D2D] hover:bg-[#173D2D]/8 cursor-pointer shrink-0"
                  >
                    {copiedKey === "usd" ? (
                      <>
                        <Check size={12} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-md">
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-wider text-[#556159]">
                      ABA KHR Account
                    </span>
                    <span className="font-semibold text-[#173D2D] tabular-nums">
                      {ABA_MERCHANT_INFO.khrAccount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("khr", ABA_MERCHANT_INFO.khrAccount)
                    }
                    className="h-7 px-2.5 inline-flex items-center gap-1 rounded border border-[#173D2D]/18 bg-[#F7F5F0] text-[11px] font-semibold text-[#173D2D] hover:bg-[#173D2D]/8 cursor-pointer shrink-0"
                  >
                    {copiedKey === "khr" ? (
                      <>
                        <Check size={12} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#556159] tabular-nums">
                <span>
                  Ref: <strong className="text-[#173D2D]">{referencePreview}</strong>
                </span>
                <span>
                  Session expires in{" "}
                  <strong className="text-[#173D2D]">
                    {mins}:{secs}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 pt-2.5 border-t border-[#173D2D]/10 text-[11px] text-[#556159]">
            <ShieldCheck
              size={14}
              className="text-[#173D2D] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              After completing your transfer, click below to automatically
              complete your reservation and open your customer receipt. Demo
              checkout — transfer verification is simulated automatically.
            </span>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-[#F7F5F0] border border-[#173D2D]/12 rounded-lg space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#556159]">
              Pay securely with Visa Debit or Credit
            </span>
            <span className="text-xs font-bold tracking-widest text-[#173D2D] border border-[#173D2D]/25 px-2 py-0.5 rounded">
              VISA
            </span>
          </div>

          <div>
            <label
              htmlFor="visa-cardholder"
              className="block text-xs font-semibold text-[#556159] mb-1"
            >
              Cardholder Name
            </label>
            <input
              id="visa-cardholder"
              type="text"
              value={cardholderName}
              onChange={(e) => onCardholderNameChange(e.target.value)}
              placeholder="Sovannary Sok"
              autoComplete="cc-name"
              disabled={isVerifying}
              className="w-full h-10 px-3 bg-[#FBF9F5] border border-[#173D2D]/18 rounded-md text-sm text-[#1A241E] disabled:opacity-60"
            />
            {errors.cardholderName && (
              <p className="mt-1 text-xs text-[#9A3412]">
                {errors.cardholderName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="visa-number"
              className="block text-xs font-semibold text-[#556159] mb-1"
            >
              Visa Card Number
            </label>
            <input
              id="visa-number"
              type="text"
              inputMode="numeric"
              value={cardNumber}
              onChange={(e) =>
                onCardNumberChange(formatVisaCardNumber(e.target.value))
              }
              placeholder="4242 4242 4242 4242"
              autoComplete="cc-number"
              maxLength={19}
              disabled={isVerifying}
              className="w-full h-10 px-3 bg-[#FBF9F5] border border-[#173D2D]/18 rounded-md text-sm text-[#1A241E] tabular-nums disabled:opacity-60"
            />
            {errors.cardNumber && (
              <p className="mt-1 text-xs text-[#9A3412]">{errors.cardNumber}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="visa-expiry"
                className="block text-xs font-semibold text-[#556159] mb-1"
              >
                Expiry (MM/YY)
              </label>
              <input
                id="visa-expiry"
                type="text"
                inputMode="numeric"
                value={expiry}
                onChange={(e) =>
                  onExpiryChange(formatCardExpiry(e.target.value))
                }
                placeholder="12/28"
                autoComplete="cc-exp"
                maxLength={5}
                disabled={isVerifying}
                className="w-full h-10 px-3 bg-[#FBF9F5] border border-[#173D2D]/18 rounded-md text-sm text-[#1A241E] tabular-nums disabled:opacity-60"
              />
              {errors.expiry && (
                <p className="mt-1 text-xs text-[#9A3412]">{errors.expiry}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="visa-cvv"
                className="block text-xs font-semibold text-[#556159] mb-1"
              >
                CVV
              </label>
              <input
                id="visa-cvv"
                type="password"
                inputMode="numeric"
                value={cvv}
                onChange={(e) =>
                  onCvvChange(e.target.value.replace(/\D/g, "").slice(0, 3))
                }
                placeholder="•••"
                autoComplete="cc-csc"
                maxLength={3}
                disabled={isVerifying}
                className="w-full h-10 px-3 bg-[#FBF9F5] border border-[#173D2D]/18 rounded-md text-sm text-[#1A241E] tabular-nums disabled:opacity-60"
              />
              {errors.cvv && (
                <p className="mt-1 text-xs text-[#9A3412]">{errors.cvv}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full Uncropped ABA QR Lightbox */}
      {showFullQr && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full ABA KHQR Payment Screen"
          className="fixed inset-0 z-[70] bg-[#0D2118]/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowFullQr(false)}
        >
          <div
            className="relative max-w-sm w-full bg-[#0E1E2E] rounded-xl overflow-hidden shadow-2xl border border-[#FBF9F5]/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowFullQr(false)}
              aria-label="Close full QR view"
              className="absolute top-3 right-3 z-10 w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#FBF9F5] text-[#173D2D] shadow cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
            <img
              src={ABA_MERCHANT_INFO.qrImagePath}
              alt={`Full ABA KHQR payment screen for ${ABA_MERCHANT_INFO.name}`}
              className="w-full h-auto max-h-[82vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
