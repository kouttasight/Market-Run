# Passkey-only accounts

Removed email collection, email/password sign-in, password recovery and invitation-password screens from the game. New account records and challenges no longer store email, and new registration requests containing email or password are rejected.

Username/passkey registration, passkey login, recovery codes, saves, rankings and radio remain. Existing authenticated legacy sessions are restricted to syncing and connecting a passkey. Conversion verifies a passkey ceremony, binds it to the authenticated player, preserves the exact player ID, saved progress and verified roles, and issues a recovery code. Once converted, the legacy session cannot authenticate that account to the game.

Existing stored player data has not been deleted. Signed-out legacy players cannot use the removed email sign-in flow; they need an existing authenticated session for conversion. Netlify's legacy identity service remains only as the verifier for these existing sessions; it has not been deleted or globally disabled.
