# Media storage configuration

Direct media upload is disabled by default with `STORAGE_ENABLED=false`. Enabling it requires `S3_BUCKET`, `S3_REGION`, and `MEDIA_PUBLIC_BASE_URL`. Set `S3_ENDPOINT` and, when required by the provider, `S3_FORCE_PATH_STYLE=true` for non-AWS S3-compatible storage.

The adapter uses the AWS SDK default credential provider chain. Never put access keys or secret keys in source control. Upload URL/session lifetimes and image/video limits are configured through `MEDIA_UPLOAD_URL_TTL_SECONDS`, `MEDIA_UPLOAD_SESSION_TTL_MINUTES`, `MEDIA_MAX_IMAGE_BYTES`, and `MEDIA_MAX_VIDEO_BYTES`.

Clients request an upload intent, upload bytes directly with the returned presigned PUT URL, complete the upload for server-side HEAD verification, and then pass the READY upload ID to post creation. MIME allowlisting does not inspect file contents; magic-byte inspection and orphan cleanup are intentionally deferred to a later media-processing phase.
