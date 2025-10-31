import { LinkedInAuth } from './src/linkedin/auth.js';

const auth = new LinkedInAuth();
const authUrl = auth.getAuthorizationUrl();
console.log('Visit:', authUrl);

// After authorization, exchange code for token
// const tokens = await auth.exchangeCodeForToken(authUrl.split('code=')[1].split('&')[0]);
// Save tokens to .env