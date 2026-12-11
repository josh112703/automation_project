type DiagnosticUser = {
  email: string | null;
  emailVerified: boolean;
} | null;

const adminDiagnosticsEmail = "joshuarico927@gmail.com";

export function isAdminDiagnosticsUser(user: DiagnosticUser): boolean {
  return Boolean(
    user?.emailVerified &&
      user.email?.trim().toLowerCase() === adminDiagnosticsEmail
  );
}

export function canViewAdminDiagnostics(user: DiagnosticUser): boolean {
  return process.env.NODE_ENV !== "production" || isAdminDiagnosticsUser(user);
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
