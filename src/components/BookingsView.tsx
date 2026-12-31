import React, { useState } from "react";
import { Mail, Phone, ReceiptText, User } from "lucide-react";
import type { Booking } from "../types/domner";
import { ArrowRightIcon, CalendarIcon, MapPinIcon } from "./DomnerIcons";
import { ReceiptView } from "./ReceiptView";

interface BookingsViewProps {
  bookings: Booking[];
  onCancelBooking: (id: string) => void;
  onExploreExperiences: () => void;
}

export function BookingsView({
  bookings,
  onCancelBooking,
  onExploreExperiences,
}: BookingsViewProps) {
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);

  const activeBookings = bookings.filter((b) => b.status === "Confirmed");
  const totalPaidUsd = activeBookings.reduce((sum, b) => sum + b.totalUsd, 0);
  const totalGuests = activeBookings.reduce((sum, b) => sum + b.guests, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="pb-6 border-b border-[#173D2D]/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#556159]">
            YOUR DOMNER RESERVATIONS
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium text-[#173D2D]">
            Bookings & Customer Receipts
          </h1>
        </div>
        <button
          type="button"
          onClick={onExploreExperiences}
          className="h-10 px-4 inline-flex items-center gap-2 rounded-md border border-[#173D2D]/20 text-sm font-semibold text-[#173D2D] hover:bg-[#173D2D]/6 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <span>Browse experiences</span>
          <ArrowRightIcon size={15} />
        </button>
      </div>

      {/* Summary Strip */}
      {bookings.length > 0 && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#556159]">
              Active Reservations
            </span>
            <span className="mt-1 block font-editorial text-3xl font-medium text-[#173D2D] tabular-nums">
              {activeBookings.length}
            </span>
          </div>
          <div className="p-4 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#556159]">
              Total Paid (USD)
            </span>
            <span className="mt-1 block font-editorial text-3xl font-medium text-[#173D2D] tabular-nums">
              ${totalPaidUsd.toFixed(2)}
            </span>
          </div>
          <div className="p-4 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#556159]">
              Total Guests
            </span>
            <span className="mt-1 block font-editorial text-3xl font-medium text-[#173D2D] tabular-nums">
              {totalGuests}
            </span>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="mt-10 p-10 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg text-center">
          <CalendarIcon size={32} className="mx-auto text-[#173D2D]/70" />
          <h2 className="mt-3 font-editorial text-2xl font-medium text-[#173D2D]">
            No bookings yet
          </h2>
          <p className="mt-2 text-sm text-[#556159] max-w-md mx-auto">
            Select any curated experience across Siem Reap, Kampot, Koh Rong, or
            Phnom Penh to reserve your spot.
          </p>
          <button
            type="button"
            onClick={onExploreExperiences}
            className="mt-5 h-10 px-5 rounded-md bg-[#173D2D] text-[#FBF9F5] text-sm font-semibold hover:bg-[#102D21] transition-colors cursor-pointer"
          >
            Explore Experiences
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((bk) => (
            <article
              key={bk.id}
              className="p-6 bg-[#FBF9F5] border border-[#173D2D]/12 rounded-lg flex flex-col md:flex-row md:items-start justify-between gap-5"
            >
              <div className="space-y-3 flex-1 min-w-0">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="tabular-nums text-[#173D2D]">
                      {bk.reference}
                    </span>
                    <span aria-hidden="true" className="text-[#556159]">
                      ·
                    </span>
                    <span
                      className={
                        bk.status === "Confirmed"
                          ? "text-[#173D2D]"
                          : "text-[#9A3412]"
                      }
                    >
                      {bk.status}
                    </span>
                    <span aria-hidden="true" className="text-[#556159]">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#556159]">
                      <MapPinIcon size={13} className="text-[#173D2D]" />
                      {bk.destinationName}
                    </span>
                  </div>

                  <h2 className="font-editorial text-xl font-medium text-[#173D2D]">
                    {bk.experienceTitle}
                  </h2>

                  <p className="text-sm text-[#556159] tabular-nums">
                    Date: {bk.date} · {bk.guests}{" "}
                    {bk.guests === 1 ? "guest" : "guests"}
                    {bk.paymentSummary && (
                      <>
                        {" · "}
                        <span className="font-medium text-[#173D2D]">
                          Paid via {bk.paymentSummary}
                        </span>
                      </>
                    )}
                    {bk.paidAt && (
                      <>
                        {" · "}
                        <span>{bk.paidAt}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Customer Contact Details */}
                <div className="pt-3 border-t border-[#173D2D]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-[#556159]">
                  <span className="inline-flex items-center gap-1.5 text-[#1A241E] font-medium">
                    <User size={13} className="text-[#173D2D] shrink-0" aria-hidden="true" />
                    <span className="truncate">{bk.travelerName}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Mail size={13} className="text-[#173D2D] shrink-0" aria-hidden="true" />
                    <span className="truncate">{bk.travelerEmail}</span>
                  </span>
                  {bk.travelerPhone && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Phone size={13} className="text-[#173D2D] shrink-0" aria-hidden="true" />
                      <span className="truncate">{bk.travelerPhone}</span>
                    </span>
                  )}
                </div>

                {bk.specialNotes && (
                  <p className="text-xs text-[#556159] bg-[#F7F5F0] border border-[#173D2D]/10 rounded px-3 py-1.5">
                    <strong className="text-[#173D2D]">Notes:</strong>{" "}
                    {bk.specialNotes}
                  </p>
                )}
              </div>

              <div className="flex md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[#173D2D]/10 shrink-0">
                <div className="md:text-right">
                  <span className="block text-[11px] uppercase tracking-wider text-[#556159]">
                    {bk.paymentStatus ?? "Paid"}
                  </span>
                  <div className="font-editorial text-2xl font-medium text-[#173D2D] tabular-nums">
                    ${bk.totalUsd.toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center md:flex-col md:items-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReceiptBooking(bk)}
                    className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#173D2D] text-[#FBF9F5] text-xs font-semibold hover:bg-[#102D21] cursor-pointer whitespace-nowrap"
                  >
                    <ReceiptText size={14} aria-hidden="true" />
                    <span>View Receipt</span>
                  </button>
                  {bk.status === "Confirmed" && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(bk.id)}
                      className="text-xs font-medium text-[#556159] hover:text-[#9A3412] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      Cancel reservation
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {receiptBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Receipt for booking ${receiptBooking.reference}`}
          className="fixed inset-0 z-50 bg-[#0D2118]/65 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FBF9F5] border border-[#173D2D]/15 rounded-lg max-w-xl w-full overflow-hidden shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
            <ReceiptView
              booking={receiptBooking}
              title="Booking Receipt"
              onClose={() => setReceiptBooking(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
