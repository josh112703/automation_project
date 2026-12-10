import { convexAuth } from "@convex-dev/auth/server";
import Facebook from "@auth/core/providers/facebook";
import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { Email } from "@convex-dev/auth/providers/Email";
import { env } from "./_generated/server";

const emailProvider = Email({
  maxAge: 60 * 60,
  async sendVerificationRequest({ identifier, token, url, provider }) {
    const apiKey = env.RESEND_API_KEY;
    const from = env.AUTH_EMAIL_FROM;
    if (!apiKey || !from) {
      throw new Error(
        "Email authentication is not configured. Set RESEND_API_KEY and AUTH_EMAIL_FROM in Convex."
      );
    }

    const isReset = provider.id === "password-reset";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: identifier,
        subject: isReset
          ? "Reset your AutoMessage password"
          : "Verify your AutoMessage email",
        text: `${isReset ? "Reset your password" : "Verify your email"} by entering this code in AutoMessage: ${token}\n\nYou can also open this link: ${url}\n\nIf you did not request this, you can ignore this email.`,
      }),
    });

    if (!response.ok) {
      console.error("Email provider request failed:", await response.text());
      throw new Error("Could not send the verification email. Please try again.");
    }
  },
});

const passwordResetProvider = { ...emailProvider, id: "password-reset" };
const emailVerificationProvider = {
  ...emailProvider,
  id: "password-verification",
};

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Facebook,
    Google,
    Password({
      reset: passwordResetProvider,
      verify: emailVerificationProvider,
      profile(params) {
        if (typeof params.email !== "string" || !params.email.trim()) {
          throw new Error("A valid email address is required");
        }
        return {
          email: params.email.trim().toLowerCase(),
          ...(typeof params.name === "string" && params.name.trim()
            ? { name: params.name.trim() }
            : {}),
        };
      },
    }),
  ],
});
