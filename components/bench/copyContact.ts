/** Preserve a manual copy route in insecure contexts and on permission denial. */
export async function copyContact(email: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(email);
    return true;
  } catch {
    window.prompt("Clipboard unavailable. Copy this email address", email);
    return false;
  }
}
