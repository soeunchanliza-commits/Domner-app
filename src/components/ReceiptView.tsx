import React from "react";
import { Check, Printer } from "lucide-react";
import type { Booking } from "../types/domner";
import { ABA_MERCHANT_INFO, formatUsdToKhr } from "../utils/payment";
import { CalendarIcon, MapPinIcon } from "./DomnerIcons";

interface ReceiptViewProps {
  booking: Booking;
  onViewBookings?: () => void;
  onClose: () => void;
  title?: string;
}

export function ReceiptView({
  booking,
  onViewBookings,
  onClose,
  title = "Payment Confirmed",
}: ReceiptViewProps) {
  const khrAmount = formatUsdToKhr(booking.totalUsd);
  const paymentLabel =
    booking.paymentMethod === "qr"
      ? booking.paymentSummary ?? `ABA KHQR (${ABA_MERCHANT_INFO.name})`
      : booking.paymentSummary ?? "Card Payment";

  return (
    <div className="p-6 space-y-5 print-receipt">
      {/* Confirmation Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#173D2D]/12">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#173D2D] text-[#FBF9F5] inline-flex items-center justify-center shrink-0">
            <Check size={22} strokeWidth={2.5} aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#173D2D]">
              DOMNER OFFICIAL RECEIPT · {booking.paymentStatus ?? "Paid"}
            </p>
            <h2 className="mt-0.5 font-editorial text-2xl font-medium text-[#173D2D]">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-[#556159] tabular-nums">
              Ref <strong className="text-[#173D2D]">{booking.reference}</strong>
              {booking.paidAt ? ` · Paid ${booking.paidAt}` : ` · ${booking.createdAt}`}
            </p>
          </div>
        </div>

        <div className="sm:text-right shrink-0">
          <span className="block text-[11px] uppercase tracking-wider text-[#556159]">
            Amount Paid
          </span>
          <span className="font-editorial text-3xl font-medium text-[#173D2D] tabular-nums">
            ${booking.totalUsd.toFixed(2)}
          </span>
          <span className="block text-xs text-[#556159] tabular-nums">
            ≈ {khrAmount}
          </span>
        </div>
      </div>

      {/* Booking Summary */}
      <div className="p-4 bg-[#F7F5F0] border border-[#173D2D]/12 rounded-lg space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#556159]">
          Reservation Summary
        </p>
        <h3 className="font-editorial text-lg font-medium text-[#173D2D]">
          {booking.experienceTitle}
        </h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#556159] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <MapPinIcon size={13} className="text-[#173D2D]" />
            {booking.destinationName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon size={13} className="text-[#173D2D]" />
            {booking.date}
          </span>
          <span>
            {booking.guests} {booking.guests === 1 ? "Guest" : "Guests"}
          </span>
          <span className="font-semibold text-[#173D2D]">
            Status: {booking.status}
          </span>
        </div>
      </div>

      {/* Customer Information & Payment Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#556159]">
            Customer Information
          </p>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#556159]">Full Name</dt>
              <dd className="font-semibold text-[#173D2D] text-right">
                {booking.travelerName}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#556159]">Email</dt>
              <dd className="font-medium text-[#1A241E] text-right break-all">
                {booking.travelerEmail}
              </dd>
            </div>
            {booking.travelerPhone && (
              <div className="flex justify-between gap-2">
                <dt className="text-[#556159]">Phone / Telegram</dt>
                <dd className="font-medium text-[#1A241E] tabular-nums text-right">
                  {booking.travelerPhone}
                </dd>
              </div>
            )}
            {booking.specialNotes && (
              <div className="pt-1.5 border-t border-[#173D2D]/10">
                <dt className="text-[#556159] mb-0.5">Pickup / Notes</dt>
                <dd className="text-[#1A241E]">{booking.specialNotes}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="p-4 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#556159]">
            Payment Details
          </p>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#556159]">Method</dt>
              <dd className="font-semibold text-[#173D2D] text-right">
                {paymentLabel}
              </dd>
            </div>
            {booking.paymentMethod === "qr" && (
              <>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#556159]">Recipient</dt>
                  <dd className="font-medium text-[#1A241E] text-right">
                    {ABA_MERCHANT_INFO.name}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#556159]">ABA USD</dt>
                  <dd className="font-medium text-[#1A241E] tabular-nums text-right">
                    {ABA_MERCHANT_INFO.usdAccount}
                  </dd>
                </div>
              </>
            )}
            <div className="flex justify-between gap-2 pt-1.5 border-t border-[#173D2D]/10">
              <dt className="text-[#556159]">Payment Status</dt>
              <dd className="font-semibold text-[#173D2D]">
                {booking.paymentStatus ?? "Paid"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5 no-print">
        <button
          type="button"
          onClick={() => window.print()}
          className="h-10 px-4 inline-flex items-center gap-2 rounded-md border border-[#173D2D]/20 text-xs font-semibold text-[#173D2D] hover:bg-[#173D2D]/6 cursor-pointer"
        >
          <Printer size={15} aria-hidden="true" />
          <span>Print Receipt</span>
        </button>

        <div className="flex items-center gap-2.5">
          {onViewBookings && (
            <button
              type="button"
              onClick={onViewBookings}
              className="h-10 px-4 rounded-md border border-[#173D2D]/20 text-xs font-semibold text-[#173D2D] hover:bg-[#173D2D]/6 cursor-pointer"
            >
              View All Bookings
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-md bg-[#173D2D] text-[#FBF9F5] text-sm font-semibold hover:bg-[#102D21] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
