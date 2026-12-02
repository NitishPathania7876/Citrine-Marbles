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
    <form onSubmit={onSubmit} className="newsletter-form">
      <div className="flex border-b border-current/25">
        <label className="sr-only" htmlFor="newsletter-email">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-current/45"
        />
        <button type="submit" disabled={submitting} className="px-2" aria-label="Subscribe">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs leading-5 opacity-65">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1"
        />
        I agree to receive occasional product and studio news. I can unsubscribe later.
      </label>
    </form>
  );
}
