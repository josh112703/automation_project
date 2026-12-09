import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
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
