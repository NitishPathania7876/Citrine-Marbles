import { afterEach, describe, expect, it, vi } from "vitest";

describe("message service Resend fallback", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("sends verification code through Resend when SKYWORK_API_TOKEN is empty and RESEND_API_KEY is set", async () => {
    vi.stubEnv("SKYWORK_API_TOKEN", "");
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.stubEnv("RESEND_FROM_EMAIL", "Citrine Marbles <onboarding@resend.dev>");

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ id: "re_email_1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmailVerificationCode } = await import("../services/message");
    await expect(
      sendEmailVerificationCode({
        email: "owner@example.com",
        code: "654321",
        expiresInMinutes: 10,
        siteName: "Website"
      })
    ).resolves.toEqual({ id: "re_email_1" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer re_test_123"
        }
      })
    );

    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sentBody).toMatchObject({
      from: "Citrine Marbles <onboarding@resend.dev>",
      to: ["owner@example.com"],
      subject: "Citrine Marbles verification code: 654321"
    });
    expect(sentBody.html).toContain("654321");
    expect(sentBody.text).toContain("654321");
  });

  it("throws MessageServiceError when Resend rejects the request", async () => {
    vi.stubEnv("SKYWORK_API_TOKEN", "");
    vi.stubEnv("RESEND_API_KEY", "re_test_123");

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ message: "You can only send testing emails to your own email address." }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmailVerificationCode, MessageServiceError } = await import("../services/message");
    await expect(
      sendEmailVerificationCode({
        email: "other@example.com",
        code: "654321",
        expiresInMinutes: 10
      })
    ).rejects.toMatchObject({
      name: "MessageServiceError",
      status: 403,
      message: "You can only send testing emails to your own email address."
    });
    await expect(
      sendEmailVerificationCode({
        email: "other@example.com",
        code: "654321",
        expiresInMinutes: 10
      })
    ).rejects.toBeInstanceOf(MessageServiceError);
  });
});
