/**
 * AcceptOfferFlow — Multi-step modal for accepting a negotiation offer.
 *
 * Step 1: Celebration — confetti animation, congrats message, auto-advance (4s).
 * Step 2: Contact Form — validated with react-hook-form + zod. Fields: name,
 *         email, phone, best time to contact, notes, consent checkbox.
 * Step 3: Confirmation — checkmark, "All Set!", next steps, navigation buttons.
 *
 * The modal can be skipped to step 2 via skipCelebration prop (used when the
 * user has already accepted but needs to complete their contact info).
 */
"use client";

import { useState, useEffect, useCallback } from "react";
import ReactConfetti from "react-confetti";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, CheckCircle, ArrowRight, PartyPopper } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { ContactFormData } from "@/lib/otd/detail-db";

// ---------------------------------------------------------------------------
// Zod schema for the contact form
// ---------------------------------------------------------------------------

const contactSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .min(10, "Please enter a valid phone number")
    .regex(/^[\d\s\-+().]+$/, "Phone number contains invalid characters"),
  bestTimeToContact: z.string().min(1, "Please select a time"),
  additionalNotes: z.string().optional(),
  consentGiven: z.literal(true, {
    message: "You must agree to share your information",
  }),
});

type ContactSchemaType = z.infer<typeof contactSchema>;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface AcceptOfferFlowProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the contact form is submitted with the form data */
  onComplete: (contactInfo: ContactFormData) => void;
  otdPrice: number;
  sellerPrice: number;
  vehicleTitle: string;
  dealerName: string;
  /** Skip directly to the contact form (e.g. when returning to complete info) */
  skipCelebration?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type Step = "celebration" | "contact" | "confirmation";

export default function AcceptOfferFlow({
  isOpen,
  onClose,
  onComplete,
  otdPrice,
  sellerPrice,
  vehicleTitle,
  dealerName,
  skipCelebration = false,
}: AcceptOfferFlowProps) {
  const [step, setStep] = useState<Step>(skipCelebration ? "contact" : "celebration");
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [showConfetti, setShowConfetti] = useState(false);

  const savings = sellerPrice - otdPrice;

  // Track window size for confetti dimensions
  useEffect(() => {
    const update = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Reset step when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(skipCelebration ? "contact" : "celebration");
      if (!skipCelebration) setShowConfetti(true);
    }
  }, [isOpen, skipCelebration]);

  // Auto-advance from celebration after 4 seconds
  useEffect(() => {
    if (step !== "celebration") return;
    const timer = setTimeout(() => setStep("contact"), 4000);
    return () => clearTimeout(timer);
  }, [step]);

  // Stop confetti after 5 seconds
  useEffect(() => {
    if (!showConfetti) return;
    const timer = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(timer);
  }, [showConfetti]);

  // Lock body scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // react-hook-form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<ContactSchemaType>({
    resolver: zodResolver(contactSchema),
    mode: "onChange",
  });

  const onSubmit = useCallback(
    (data: ContactSchemaType) => {
      const contactInfo: ContactFormData = {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        bestTimeToContact: data.bestTimeToContact,
        additionalNotes: data.additionalNotes ?? "",
        consentGiven: data.consentGiven,
      };
      onComplete(contactInfo);
      setStep("confirmation");
      reset();
    },
    [onComplete, reset]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Confetti layer — renders above backdrop but behind modal */}
      {showConfetti && (
        <ReactConfetti
          width={windowSize.width}
          height={windowSize.height}
          recycle={false}
          numberOfPieces={300}
          style={{ position: "fixed", top: 0, left: 0, zIndex: 51 }}
        />
      )}

      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div
        className="relative z-[52] w-full max-w-lg mx-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Step 1: Celebration */}
        {step === "celebration" && (
          <div className="flex flex-col items-center text-center px-8 py-12">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 mb-6">
              <PartyPopper className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              Congratulations!
            </h2>
            <p className="text-[var(--muted-foreground)] mt-2 max-w-sm">
              You&apos;re accepting the offer on your{" "}
              <span className="font-semibold text-[var(--foreground)]">
                {vehicleTitle}
              </span>
            </p>
            {savings > 0 && (
              <div className="mt-4 rounded-lg bg-green-50 border border-green-200 px-6 py-3">
                <p className="text-sm text-[var(--muted-foreground)]">
                  You&apos;re saving
                </p>
                <p className="text-3xl font-bold text-green-700">
                  {formatPrice(savings)}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  off the original sticker price
                </p>
              </div>
            )}
            <button
              onClick={() => setStep("contact")}
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium px-6 py-2.5 hover:opacity-90 transition-opacity text-sm"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Step 2: Contact Form */}
        {step === "contact" && (
          <div className="px-8 py-8">
            <h2 className="text-xl font-bold text-[var(--foreground)] mb-1">
              Share Your Contact Info
            </h2>
            <p className="text-sm text-[var(--muted-foreground)] mb-6">
              {dealerName} needs your details to finalize the deal.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                  Full Name *
                </label>
                <input
                  {...register("fullName")}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  placeholder="John Doe"
                />
                {errors.fullName && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                  Email *
                </label>
                <input
                  {...register("email")}
                  type="email"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  placeholder="john@example.com"
                />
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                  Phone *
                </label>
                <input
                  {...register("phone")}
                  type="tel"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  placeholder="(555) 123-4567"
                />
                {errors.phone && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              {/* Best Time */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                  Best Time to Contact *
                </label>
                <select
                  {...register("bestTimeToContact")}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select a time...
                  </option>
                  <option value="morning">Morning (9am - 12pm)</option>
                  <option value="afternoon">Afternoon (12pm - 5pm)</option>
                  <option value="evening">Evening (5pm - 8pm)</option>
                  <option value="anytime">Anytime</option>
                </select>
                {errors.bestTimeToContact && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.bestTimeToContact.message}
                  </p>
                )}
              </div>

              {/* Additional Notes */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                  Additional Notes
                </label>
                <textarea
                  {...register("additionalNotes")}
                  rows={3}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
                  placeholder="Anything else the dealer should know..."
                />
              </div>

              {/* Consent */}
              <div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    {...register("consentGiven")}
                    type="checkbox"
                    className="mt-0.5 rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] h-4 w-4"
                  />
                  <span className="text-xs text-[var(--muted-foreground)]">
                    I agree to share my contact information with {dealerName} so
                    they can reach out to finalize this purchase. *
                  </span>
                </label>
                {errors.consentGiven && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.consentGiven.message}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] font-medium py-2.5 text-sm hover:bg-[var(--accent)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isValid}
                  className="flex-1 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold py-2.5 text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send My Info
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {step === "confirmation" && (
          <div className="flex flex-col items-center text-center px-8 py-12">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 mb-6">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              All Set!
            </h2>
            <p className="text-[var(--muted-foreground)] mt-2 max-w-sm">
              Your information has been sent to {dealerName}. Here&apos;s what
              happens next:
            </p>

            <ul className="mt-6 text-left text-sm text-[var(--foreground)] space-y-3 w-full max-w-sm">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 mt-0.5 text-green-500 shrink-0" />
                <span>The dealer will receive your contact information</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 mt-0.5 text-green-500 shrink-0" />
                <span>
                  Expect a call or email within 1 business day
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 mt-0.5 text-green-500 shrink-0" />
                <span>
                  Your AI agent will continue monitoring for any issues
                </span>
              </li>
            </ul>

            <div className="flex gap-3 mt-8 w-full max-w-sm">
              <a
                href="/"
                className="flex-1 flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] font-medium py-2.5 text-sm hover:bg-[var(--accent)] transition-colors"
              >
                Back to Dashboard
              </a>
              <button
                onClick={onClose}
                className="flex-1 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold py-2.5 text-sm hover:opacity-90 transition-opacity"
              >
                Continue Viewing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
