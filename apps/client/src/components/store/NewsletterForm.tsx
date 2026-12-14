import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { subscribe } from "@/lib/storefront";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!consent) {
      toast.error("Please confirm that you want to receive Citrinemarbles updates.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await subscribe({ email, consent: true });
      toast.success(result.alreadySubscribed ? "You are already subscribed." : "Welcome to Citrinemarbles.");
      setEmail("");
      setConsent(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Subscription failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="newsletter-form w-full">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <label className="sr-only" htmlFor="newsletter-email">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email address"
          className="min-h-[44px] w-full min-w-0 flex-1 border border-[#D9D0C3] bg-white px-3.5 py-2.5 text-sm text-[#222222] outline-none placeholder:text-[#6E6A64] focus:border-[#B89B72]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 bg-[#B89B72] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A6885E] disabled:opacity-60"
          aria-label="Subscribe"
        >
          <span>{submitting ? "Joining..." : "Join"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <label className="mt-3 flex min-h-[44px] items-start gap-2.5 py-1 text-xs leading-5 text-[#6E6A64] cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#B89B72]"
        />
        <span>I agree to receive new launches and private preview updates. I can unsubscribe anytime.</span>
      </label>
    </form>
  );
}
