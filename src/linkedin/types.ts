export interface LinkedInProfile {
  id: string;
  firstName: string;
  lastName: string;
  headline?: string;
  profilePicture?: string;
}

export interface LinkedInPost {
  id: string;
  author: string;
  text: string;
  visibility: 'PUBLIC' | 'CONNECTIONS';
  createdAt: string;
  url: string;
}

export interface LinkedInMediaAsset {
  asset: string;
  uploadUrl: string;
}

export interface LinkedInPostAnalytics {
  postId: string;
  likes: number;
  comments: number;
  shares: number;
  impressions?: number;
}

export interface CreatePostRequest {
  content: string;
  visibility: 'PUBLIC' | 'CONNECTIONS';
  mediaUrns?: string[];
  articleLink?: {
    url: string;
    title?: string;
    description?: string;
  };
}

export interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  token_type: string;
}
