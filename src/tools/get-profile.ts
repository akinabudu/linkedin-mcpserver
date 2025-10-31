import { z } from 'zod';
import { LinkedInAuth } from '../linkedin/auth.js';
import { LinkedInClient } from '../linkedin/client.js';

export const getProfileSchema = z.object({});

export async function getProfile() {
  const auth = new LinkedInAuth();
  const client = new LinkedInClient(auth);

  const profile = await client.getProfile();

  return {
    success: true,
    profile: {
      id: profile.id,
      first_name: profile.firstName,
      last_name: profile.lastName,
      headline: profile.headline,
      profile_picture: profile.profilePicture,
    },
  };
}
