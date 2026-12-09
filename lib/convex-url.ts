const missingConfigurationMessage =
  "Convex is not configured. Run `npx convex dev` or set NEXT_PUBLIC_CONVEX_URL in .env.local.";

export function getConvexUrl(): string {
  const configuredUrl =
    process.env.NEXT_PUBLIC_CONVEX_URL ||
    process.env.CONVEX_URL;

  if (configuredUrl) {
    return configuredUrl;
  }

  const deployment = process.env.CONVEX_DEPLOYMENT;
  if (deployment) {
    const [, name] = deployment.split(":", 2);
    if (name) {
      return `https://${name}.convex.cloud`;
    }
  }

  throw new Error(missingConfigurationMessage);
}
