interface CloudflareEnv {
  DB: D1Database;
  MEDIA?: R2Bucket;
  MEDIA_KV?: KVNamespace;
  ASSETS: Fetcher;
  EDGE_LIMIT?: RateLimit;
  WRITE_LIMIT?: RateLimit;
  PERSON_LIMIT?: RateLimit;
  PERSON_WRITE_LIMIT?: RateLimit;
  SEARCH_LIMIT?: RateLimit;
  VERSION?: WorkerVersionMetadata;
  SITE_URL: string;
  DEV_LOGIN?: string;
  DEV_OAUTH?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
  OWNER_GITHUB_ID?: string;
  OWNER_GOOGLE_ID?: string;
  DATABASE_MB?: string;
  DATA_KEY?: string;
  SIGN_IN?: string;
}
