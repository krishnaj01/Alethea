"""
Storage abstraction layer.

Why this exists:
Hosted environments (Render, Railway, Fly.io, ECS, etc.) almost always run on
ephemeral or read-only filesystems -- anything written to disk disappears on
redeploy/restart, and won't be shared across multiple backend instances.
So uploaded PDFs cannot live in a local `uploads/` folder in production.

This module gives you one interface (`storage`) with `save`, `read`,
`get_url`, and `delete`. Locally it writes to disk (STORAGE_BACKEND=local).
In production, set STORAGE_BACKEND=s3 and point it at AWS S3, Cloudflare R2,
or any S3-compatible bucket (MinIO, Backblaze B2, etc.) -- same code path,
just different env vars. Nothing else in the app needs to change.
"""
from __future__ import annotations

import abc
from pathlib import Path
from typing import BinaryIO

from app.core.config import settings


class StorageBackend(abc.ABC):
    @abc.abstractmethod
    def save(self, key: str, file_obj: BinaryIO, content_type: str | None = None) -> None:
        ...

    @abc.abstractmethod
    def read(self, key: str) -> bytes:
        ...

    @abc.abstractmethod
    def get_url(self, key: str, expires_in: int = 3600) -> str:
        """Return a URL the frontend can use to fetch/stream the file."""
        ...

    @abc.abstractmethod
    def delete(self, key: str) -> None:
        ...


class LocalStorage(StorageBackend):
    """Dev-only. Do NOT use this in a hosted/production environment --
    the disk is ephemeral and not shared across instances."""

    def __init__(self, base_dir: str = "uploads"):
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        # key is namespaced like "{user_id}/{document_id}/{filename}"
        p = (self.base_dir / key).resolve()
        if self.base_dir.resolve() not in p.parents and p != self.base_dir.resolve():
            raise ValueError("Invalid storage key")
        p.parent.mkdir(parents=True, exist_ok=True)
        return p

    def save(self, key: str, file_obj: BinaryIO, content_type: str | None = None) -> None:
        with open(self._path(key), "wb") as f:
            f.write(file_obj.read())

    def read(self, key: str) -> bytes:
        with open(self._path(key), "rb") as f:
            return f.read()

    def get_url(self, key: str, expires_in: int = 3600) -> str:
        # Served back through our own API (see app/api/documents.py),
        # not a direct file URL.
        return f"/api/documents/file/{key}"

    def delete(self, key: str) -> None:
        try:
            self._path(key).unlink()
        except FileNotFoundError:
            pass


class S3Storage(StorageBackend):
    """Works with Backblaze B2, AWS S3, Cloudflare R2, MinIO -- anything
    that speaks the S3 API. Reads B2_* settings first (Backblaze's own
    naming), falling back to the generic S3_* names for any other provider."""

    def __init__(self):
        import boto3  # local import so boto3 is only required when used

        bucket = settings.B2_BUCKET_NAME or settings.S3_BUCKET_NAME
        region = settings.B2_REGION or settings.S3_REGION
        endpoint = settings.B2_ENDPOINT_URL or settings.S3_ENDPOINT_URL
        access_key = settings.B2_ACCESS_KEY_ID or settings.S3_ACCESS_KEY_ID
        secret_key = settings.B2_SECRET_ACCESS_KEY or settings.S3_SECRET_ACCESS_KEY

        if not bucket or not endpoint or not access_key or not secret_key:
            raise ValueError(
                "STORAGE_BACKEND=s3 but bucket/endpoint/credentials are missing. "
                "Set B2_BUCKET_NAME, B2_ENDPOINT_URL, B2_ACCESS_KEY_ID, "
                "B2_SECRET_ACCESS_KEY (or the S3_* equivalents) in .env."
            )

        self.bucket = bucket
        self._client = boto3.client(
            "s3",
            region_name=region or None,
            endpoint_url=endpoint or None,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
        )

    def save(self, key: str, file_obj: BinaryIO, content_type: str | None = None) -> None:
        extra_args = {"ContentType": content_type} if content_type else {}
        self._client.upload_fileobj(file_obj, self.bucket, key, ExtraArgs=extra_args)

    def read(self, key: str) -> bytes:
        obj = self._client.get_object(Bucket=self.bucket, Key=key)
        return obj["Body"].read()

    def get_url(self, key: str, expires_in: int = 3600) -> str:
        # Pre-signed URL -- frontend/browser can fetch this directly without
        # going through our backend, and it expires automatically.
        return self._client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self.bucket, "Key": key},
            ExpiresIn=expires_in,
        )

    def delete(self, key: str) -> None:
        self._client.delete_object(Bucket=self.bucket, Key=key)


def _build_storage() -> StorageBackend:
    if settings.STORAGE_BACKEND == "s3":
        return S3Storage()
    return LocalStorage(base_dir=settings.LOCAL_STORAGE_DIR)


storage = _build_storage()
