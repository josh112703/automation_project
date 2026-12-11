type DiagnosticUser = {
  email: string | null;
  emailVerified: boolean;
} | null;

const adminDiagnosticsEmail = "joshuarico927@gmail.com";

export function canViewAdminDiagnostics(user: DiagnosticUser): boolean {
  const isAdmin =
    user?.emailVerified &&
    user.email?.trim().toLowerCase() === adminDiagnosticsEmail;

  return process.env.NODE_ENV !== "production" || Boolean(isAdmin);
}

export function getDiagnosticMessage(
  details: string,
  user: DiagnosticUser
): string {
  return canViewAdminDiagnostics(user)
    ? details
    : "A required service is temporarily unavailable. Please try again later.";
}

export function getDiagnosticTitle(title: string, user: DiagnosticUser): string {
  return canViewAdminDiagnostics(user)
    ? title
    : "Service temporarily unavailable";
}
