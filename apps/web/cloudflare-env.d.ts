interface CloudflareEnv {
  DB: D1Database;
  MEDIA?: R2Bucket;
  MEDIA_KV?: KVNamespace;
  ASSETS: Fetcher;
  EDGE_LIMIT?: RateLimit;
  WRITE_LIMIT?: RateLimit;
  VERSION?: WorkerVersionMetadata;
  SITE_URL: string;
  AI_MODEL: string;
  FREE_AI_CREDITS: string;
  DEV_LOGIN?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  AI_DAILY_LIMIT?: string;
  OWNER_GITHUB_ID?: string;
  DATA_KEY?: string;
  SIGN_IN?: string;
}
