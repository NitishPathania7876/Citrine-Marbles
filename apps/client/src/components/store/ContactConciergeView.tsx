import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  Video
} from "lucide-react";
import { toast } from "sonner";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { ScrollReveal } from "@/components/store/ShowroomSections";
import { buildWhatsAppHref } from "@/lib/stone-catalog";
import { sendInquiry } from "@/lib/storefront";

const INQUIRY_TYPES = [
  "Architectural Marble & Flooring",
  "Wedding & Corporate Gifting",
  "Architect / Interior Designer Trade",
  "Book Showroom Visit"
] as const;

type InquiryCategory = (typeof INQUIRY_TYPES)[number];

export function ContactConciergeView() {
  const { settings } = useCurrency();
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get("subject") || "";

  const [inquiryType, setInquiryType] = useState<InquiryCategory>(() => {
    if (/gift|wedding|bulk/i.test(initialSubject)) return "Wedding & Corporate Gifting";
    if (/visit|appointment/i.test(initialSubject)) return "Book Showroom Visit";
    if (/trade|architect/i.test(initialSubject)) return "Architect / Interior Designer Trade";
    return "Architectural Marble & Flooring";
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [quantityOrDate, setQuantityOrDate] = useState("");
  const [notes, setNotes] = useState(initialSubject ? `${initialSubject}\n` : "");
  const [requestSampleOrVideo, setRequestSampleOrVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [isOpenToday, setIsOpenToday] = useState<boolean | null>(null);

  useEffect(() => {
    // Sun = 0; Mon-Sat 10:00–19:30 IST considered live showroom hours
    const now = new Date();
    const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const istMinutes = (utcMinutes + 330) % 1440;
    const istDayOffset = utcMinutes + 330 >= 1440 ? 1 : 0;
    const istDay = (now.getUTCDay() + istDayOffset) % 7;
    const openNow = istDay !== 0 && istMinutes >= 600 && istMinutes <= 1170;
    setIsOpenToday(openNow);
  }, []);

  const studioAddress = settings.address?.trim() || "Udaipur, Rajasthan, India";
  const contactPhone = settings.contact_phone?.trim() || "";
  const contactEmail = settings.contact_email?.trim() || "contact@citrinemarbles.com";
  const instagramUrl = settings.instagram_url?.startsWith("https://") ? settings.instagram_url : "";
  const facebookUrl = settings.facebook_url?.startsWith("https://") ? settings.facebook_url : "";

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `Citrine Marbles ${studioAddress}`
  )}`;
  const mapEmbedUrl = settings.map_embed_url?.startsWith("https://")
    ? settings.map_embed_url
    : `https://www.google.com/maps?q=${encodeURIComponent(studioAddress)}&output=embed`;

  const whatsappUrl = buildWhatsAppHref(
    settings,
    "Hello Citrine Marbles Concierge, I would like instant slab videos / a live showroom video tour / catalog PDF."
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedNotes = notes.trim();
    const compiledMessage = [
      `Inquiry Category: ${inquiryType}`,
      city.trim() ? `City / Location: ${city.trim()}` : "",
      quantityOrDate.trim() ? `Estimated Quantity / Event Date: ${quantityOrDate.trim()}` : "",
      `Free Stone Samples / Video Call Requested: ${requestSampleOrVideo ? "Yes" : "No"}`,
      `Project Notes: ${trimmedNotes || "Please contact me regarding Citrine Marbles."}`
    ]
      .filter(Boolean)
      .join("\n");

    setSubmitting(true);
    try {
      await sendInquiry({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: `${inquiryType}${city.trim() ? ` · ${city.trim()}` : ""}`,
        message: compiledMessage.length >= 10 ? compiledMessage : `${compiledMessage} — Concierge inquiry.`
      });
      setSubmittedRef(inquiryType);
      setFullName("");
      setEmail("");
      setPhone("");
      setCity("");
      setQuantityOrDate("");
      setNotes("");
      setRequestSampleOrVideo(false);
      toast.success("Your bespoke concierge inquiry has been received.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your inquiry");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* 1. Editorial Obsidian Banner */}
      <section className="relative overflow-hidden border-b border-[#C8A45D]/35 bg-[#121212] py-16 text-[#F8F6F2] md:py-24">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        >
          <path
            d="M-40 120 C 260 40, 480 230, 820 150 C 1090 85, 1260 220, 1490 145"
            fill="none"
            stroke="rgba(200, 164, 93, 0.38)"
            strokeWidth="1.5"
          />
          <path
            d="M-20 290 C 310 210, 560 360, 910 260 C 1180 180, 1320 310, 1480 250"
            fill="none"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1.2"
          />
        </svg>

        <div className="site-container relative z-[1] max-w-4xl text-center">
          <p className="hero-stagger-1 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C8A45D]">
            <span className="inline-block h-px w-7 bg-[#C8A45D]" />
            Private Showroom &amp; Bespoke Concierge
            <span className="inline-block h-px w-7 bg-[#C8A45D]" />
          </p>
          <h1 className="hero-stagger-2 mt-4 font-display text-4xl font-normal leading-[1.02] text-[#F8F6F2] sm:text-5xl md:text-6xl">
            {settings.contact_heading || "Visit Our Gallery or Begin a Bespoke Commission"}
          </h1>
          <p className="hero-stagger-3 mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/70 md:text-base">
            {settings.contact_intro ||
              "Speak directly with our Udaipur stone specialists for architectural slab selection, live video lot walkthroughs, royal wedding gifting, or private showroom appointments."}
          </p>
        </div>
      </section>

      {/* 2. Asymmetrical Two-Column Concierge Layout */}
      <section className="bg-[#121212] py-14 text-[#F8F6F2] md:py-20">
        <div className="site-container grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Left Column — Dark Glassmorphic Concierge Cards */}
          <div className="grid gap-5">
            <ScrollReveal direction="left">
              <article className="concierge-dark-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                      01 · Flagship Showroom Address
                    </p>
                    <h2 className="mt-2 font-display text-2xl text-white">
                      Citrine Marbles Udaipur Atelier
                    </h2>
                  </div>
                  <MapPin className="h-5 w-5 shrink-0 text-[#C8A45D]" />
                </div>
                <p className="mt-3 text-sm leading-6 text-white/75">{studioAddress}</p>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 border-b border-[#C8A45D] pb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#C8A45D] transition-colors hover:text-white"
                >
                  Get Directions on Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </article>
            </ScrollReveal>

            <ScrollReveal direction="left" delayMs={60}>
              <article className="concierge-dark-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                      02 · Direct Consultation &amp; Sales Line
                    </p>
                    <h2 className="mt-2 font-display text-2xl text-white">
                      Speak with Our Studio Specialists
                    </h2>
                  </div>
                  <Phone className="h-5 w-5 shrink-0 text-[#C8A45D]" />
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  {contactPhone ? (
                    <a
                      href={`tel:${contactPhone}`}
                      className="flex items-center gap-2.5 text-white/85 transition-colors hover:text-[#C8A45D]"
                    >
                      <Phone className="h-4 w-4 text-[#C8A45D]" />
                      <span>{contactPhone}</span>
                    </a>
                  ) : (
                    <p className="flex items-center gap-2.5 text-white/55">
                      <Phone className="h-4 w-4 text-[#C8A45D]/70" />
                      <span>Direct phone line updated via studio admin</span>
                    </p>
                  )}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="flex items-center gap-2.5 text-white/85 transition-colors hover:text-[#C8A45D]"
                  >
                    <Mail className="h-4 w-4 text-[#C8A45D]" />
                    <span>{contactEmail}</span>
                  </a>
                </div>
                {(instagramUrl || facebookUrl) && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-4">
                    {instagramUrl && (
                      <a
                        href={instagramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="border border-[#C8A45D]/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#121212]"
                      >
                        Instagram
                      </a>
                    )}
                    {facebookUrl && (
                      <a
                        href={facebookUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="border border-[#C8A45D]/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#121212]"
                      >
                        Facebook
                      </a>
                    )}
                  </div>
                )}
              </article>
            </ScrollReveal>

            <ScrollReveal direction="left" delayMs={120}>
              <article className="concierge-dark-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                      03 · Showroom Hours
                    </p>
                    <h2 className="mt-2 font-display text-2xl text-white">
                      Gallery &amp; Slab Viewing Schedule
                    </h2>
                  </div>
                  <Clock className="h-5 w-5 shrink-0 text-[#C8A45D]" />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                      isOpenToday === true
                        ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                        : "border-[#C8A45D]/50 bg-[#C8A45D]/15 text-[#C8A45D]"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {isOpenToday === true ? "Open Today" : "Private Appointments Available"}
                  </span>
                </div>
                <dl className="mt-4 space-y-1.5 text-xs text-white/70">
                  <div className="flex justify-between gap-4">
                    <dt>Monday – Saturday</dt>
                    <dd className="font-medium text-white">10:00 AM – 7:30 PM IST</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Sunday</dt>
                    <dd className="font-medium text-[#C8A45D]">Private Appointments Only</dd>
                  </div>
                </dl>
              </article>
            </ScrollReveal>

            <ScrollReveal direction="left" delayMs={180}>
              <article className="relative overflow-hidden border border-[#C8A45D] bg-gradient-to-br from-[#211C13] via-[#171512] to-[#121212] p-6 shadow-[0_20px_50px_-24px_rgba(200,164,93,0.45)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                      <Sparkles className="h-3.5 w-3.5" /> 04 · Instant WhatsApp Concierge
                    </p>
                    <h2 className="mt-2 font-display text-2xl text-white">
                      Live Slab Videos &amp; Showroom Video Tour
                    </h2>
                  </div>
                  <MessageCircle className="h-6 w-6 shrink-0 text-[#C8A45D]" />
                </div>
                <p className="mt-3 text-sm leading-6 text-white/75">
                  Request high-resolution slab walkthrough videos, book a live WhatsApp video call
                  inside our Udaipur yard, or receive curated catalog PDFs immediately.
                </p>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="contact-gold-shimmer-btn mt-5 inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#121212]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Start Direct WhatsApp Chat
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryType("Book Showroom Visit");
                      setRequestSampleOrVideo(true);
                      document.getElementById("concierge-inquiry-form")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="contact-gold-shimmer-btn mt-5 inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#121212]"
                  >
                    <Video className="h-4 w-4" />
                    Schedule Live Video Tour / Slab Video
                  </button>
                )}
              </article>
            </ScrollReveal>
          </div>

          {/* Right Column — Warm Alabaster Interactive Concierge Form + Reassurance Strip */}
          <ScrollReveal direction="right" delayMs={80}>
            <div className="space-y-6">
              <div
                id="concierge-inquiry-form"
                className="border border-[#C8A45D]/40 bg-[#F8F6F2] p-6 text-[#121212] shadow-2xl md:p-9"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C8A45D]">
                  Bespoke Commission &amp; Visit Desk
                </p>
                <h2 className="mt-2 font-display text-3xl text-[#121212] md:text-4xl">
                  {settings.contact_form_heading || "Tell us about your project or visit."}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#5E584F]">
                  {settings.contact_form_body ||
                    "Select your inquiry category below—your request routes directly to the Citrine Marbles Udaipur concierge desk."}
                </p>

                {/* Inquiry Type Toggle Pills */}
                <div
                  className="mt-6 flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="Select inquiry type"
                >
                  {INQUIRY_TYPES.map((type) => {
                    const active = inquiryType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setInquiryType(type)}
                        className={`relative border px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                          active
                            ? "border-[#121212] text-[#C8A45D]"
                            : "border-[#C8A45D]/35 bg-white text-[#4A433B] hover:border-[#C8A45D] hover:text-[#121212]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="contact-inquiry-pill"
                            transition={{ type: "spring", stiffness: 360, damping: 32 }}
                            className="absolute inset-0 bg-[#121212]"
                          />
                        )}
                        <span className="relative z-[1]">{type}</span>
                      </button>
                    );
                  })}
                </div>

                {submittedRef ? (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="mt-8 border border-[#C8A45D]/50 bg-white p-7 text-center"
                  >
                    <CheckCircle2 className="mx-auto h-10 w-10 text-[#C8A45D]" />
                    <h3 className="mt-4 font-display text-3xl text-[#121212]">
                      Concierge Request Received
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#5E584F]">
                      Thank you for contacting Citrine Marbles regarding{" "}
                      <strong className="text-[#121212]">{submittedRef}</strong>. Our Udaipur studio
                      specialist will respond shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="mt-6 inline-flex items-center gap-2 border border-[#121212] bg-[#121212] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#121212]"
                    >
                      Send Another Inquiry <ArrowRight className="h-4 w-4" />
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-7 grid gap-4 sm:grid-cols-2">
                    <div className="floating-field">
                      <input
                        id="concierge-name"
                        type="text"
                        required
                        minLength={2}
                        placeholder=" "
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        className="floating-input peer"
                      />
                      <label htmlFor="concierge-name" className="floating-label">
                        Full Name *
                      </label>
                    </div>

                    <div className="floating-field">
                      <input
                        id="concierge-email"
                        type="email"
                        required
                        placeholder=" "
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className="floating-input peer"
                      />
                      <label htmlFor="concierge-email" className="floating-label">
                        Email Address *
                      </label>
                    </div>

                    <div className="floating-field">
                      <input
                        id="concierge-phone"
                        type="tel"
                        placeholder=" "
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        className="floating-input peer"
                      />
                      <label htmlFor="concierge-phone" className="floating-label">
                        Phone / WhatsApp Number
                      </label>
                    </div>

                    <div className="floating-field">
                      <input
                        id="concierge-city"
                        type="text"
                        placeholder=" "
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                        className="floating-input peer"
                      />
                      <label htmlFor="concierge-city" className="floating-label">
                        City / Location
                      </label>
                    </div>

                    <div className="floating-field sm:col-span-2">
                      <input
                        id="concierge-qty"
                        type="text"
                        placeholder=" "
                        value={quantityOrDate}
                        onChange={(event) => setQuantityOrDate(event.target.value)}
                        className="floating-input peer"
                      />
                      <label htmlFor="concierge-qty" className="floating-label">
                        Estimated Quantity (sq. ft. / Gift Boxes) or Event Date
                      </label>
                    </div>

                    <div className="floating-field sm:col-span-2">
                      <textarea
                        id="concierge-notes"
                        rows={4}
                        placeholder=" "
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        className="floating-input floating-textarea peer"
                      />
                      <label htmlFor="concierge-notes" className="floating-label">
                        Project Notes, Preferred Stone &amp; Finish
                      </label>
                    </div>

                    <label className="sm:col-span-2 flex cursor-pointer items-center gap-3 border border-[#C8A45D]/35 bg-white px-4 py-3.5 text-xs font-medium text-[#121212] transition-colors hover:border-[#C8A45D]">
                      <input
                        type="checkbox"
                        checked={requestSampleOrVideo}
                        onChange={(event) => setRequestSampleOrVideo(event.target.checked)}
                        className="h-4 w-4 accent-[#C8A45D]"
                      />
                      <span>Request Free Stone Samples / Schedule Video Call</span>
                    </label>

                    <div className="sm:col-span-2 pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="contact-gold-shimmer-btn inline-flex min-h-[3.3rem] w-full items-center justify-center gap-2 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#121212] disabled:opacity-60"
                      >
                        {submitting ? "Dispatching to Udaipur Studio…" : "Submit Concierge Inquiry"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 3-Column Reassurance Strip */}
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Video, title: "Live Video Slab Selection", sub: "Inspect full lots remotely" },
                  { icon: Package, title: "Custom Sample Box Dispatch", sub: "Curated finishes shipped" },
                  { icon: ShieldCheck, title: "Pan-India Insured Delivery", sub: "Foam-cushioned timber crates" }
                ].map(({ icon: Icon, title, sub }) => (
                  <div
                    key={title}
                    className="flex items-start gap-3 border border-[#C8A45D]/30 bg-[#181715] p-4"
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]" />
                    <div>
                      <p className="text-xs font-semibold text-white">{title}</p>
                      <p className="mt-0.5 text-[11px] text-white/55">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 3. Full-Width Stylized Dark-Mode Google Map with Custom Gold Pin */}
      <section className="relative border-t border-[#C8A45D]/35 bg-[#121212]">
        <div className="relative h-[22rem] w-full overflow-hidden md:h-[27rem]">
          <iframe
            title="Citrine Marbles Udaipur Showroom Map"
            src={mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0 grayscale invert-[92%] contrast-90 brightness-90"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121212] via-transparent to-[#121212]/45" />

          {/* Custom Champagne Gold Center Pin Marker */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative flex flex-col items-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#121212] bg-[#C8A45D] text-[#121212] shadow-[0_0_28px_rgba(200,164,93,0.9)]">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="mt-2 whitespace-nowrap border border-[#C8A45D]/70 bg-[#121212]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D] backdrop-blur-sm">
                Citrine Marbles · Udaipur
              </span>
            </div>
          </div>

          <div className="site-container pointer-events-none absolute inset-x-0 bottom-5 flex flex-wrap items-end justify-between gap-4">
            <div className="pointer-events-auto border border-[#C8A45D]/40 bg-[#121212]/90 px-5 py-3.5 backdrop-blur-md">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                Showroom Coordinates
              </p>
              <p className="mt-1 text-xs text-white/85">{studioAddress}</p>
            </div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="pointer-events-auto inline-flex items-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
            >
              Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
