import { OAuth2Client } from 'google-auth-library';

/**
 * Verifies a Google ID token received from Google Identity Services
 * @param {string} idToken The JWT credential returned by Google
 * @returns {Promise<object>} Extracted verified Google profile
 */
export const verifyGoogleIdToken = async (idToken) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new Error(
      'Google OAuth is not configured on the server. Please set GOOGLE_CLIENT_ID in server environment variables.'
    );
  }

  if (!idToken) {
    throw new Error('Google ID token is required.');
  }

  const client = new OAuth2Client(clientId);

  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });

  const payload = ticket.getPayload();

  if (!payload) {
    throw new Error('Failed to extract Google user payload.');
  }

  if (!payload.email_verified) {
    throw new Error('Your Google email address is not verified by Google.');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || '',
    picture: payload.picture || '',
    emailVerified: payload.email_verified,
  };
};
