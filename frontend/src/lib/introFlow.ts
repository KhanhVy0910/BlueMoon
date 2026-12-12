let bypassIntroOnce = false

/**
 * Marks the next mount of LoginPage to open directly on the login panel
 * during in-app SPA navigation (logout, auth redirect, password reset return).
 * Resets automatically on any full browser page reload (F5).
 */
export function markBypassIntroOnce(): void {
  bypassIntroOnce = true
}

export function consumeBypassIntroOnce(): boolean {
  if (!bypassIntroOnce) return false
  bypassIntroOnce = false
  return true
}
