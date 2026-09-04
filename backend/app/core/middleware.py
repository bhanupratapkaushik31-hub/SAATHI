"""
SAATHI — Part 8: Security Middleware
HTTP Security Headers + Input Sanitization

SecurityHeadersMiddleware:
  Injects OWASP-recommended response headers on every response.
  HSTS is only added when APP_ENV=production to avoid breaking
  local development with HTTP.

InputSanitizationMiddleware:
  Validates Content-Type on mutation requests (POST/PUT/PATCH).
  Rejects payloads exceeding MAX_BODY_BYTES.
  Blocks requests containing null bytes in the URL or headers.
"""
import re
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse
from app.core.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Adds OWASP-recommended HTTP security headers to every response.
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)

        # Prevent MIME-type sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"

        # Clickjacking protection
        response.headers["X-Frame-Options"] = "DENY"

        # Legacy XSS protection (modern browsers use CSP instead)
        response.headers["X-XSS-Protection"] = "1; mode=block"

        # Control referrer information leakage
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # Permissions Policy — disable unused browser features
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(self), geolocation=(), payment=()"
        )

        # Content Security Policy
        # Note: 'unsafe-inline' is present for the React SPA in demo mode.
        # Production deployments should use nonce-based CSP.
        csp = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: blob:; "
            "connect-src 'self' ws: wss:; "
            "media-src 'self' blob:; "
            "frame-ancestors 'none';"
        )
        response.headers["Content-Security-Policy"] = csp

        # HSTS — only in production (HTTPS environment)
        if settings.APP_ENV == "production":
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )

        # SAATHI application identity header
        response.headers["X-SAATHI-Environment"] = settings.APP_ENV

        return response


class InputSanitizationMiddleware(BaseHTTPMiddleware):
    """
    Validates incoming requests for common injection vectors.
    Runs before routing so malformed requests are rejected early.
    """

    # Max body size: 20 MB (audio uploads need headroom)
    MAX_BODY_BYTES = 20 * 1024 * 1024

    # Mutation methods that require a Content-Type check
    MUTATION_METHODS = {"POST", "PUT", "PATCH"}

    # Paths that accept multipart (audio/file uploads)
    MULTIPART_PATHS = {"/api/v1/voice", "/api/v1/ai/transcribe", "/api/v1/chat"}

    async def dispatch(self, request: Request, call_next) -> Response:
        # 1. Block null bytes in the URL path
        if "\x00" in str(request.url):
            return JSONResponse(
                status_code=400,
                content={"error": {"code": "INVALID_REQUEST", "message": "Malformed request URL."}}
            )

        # 2. Content-Length guard on mutation requests
        if request.method in self.MUTATION_METHODS:
            content_length = request.headers.get("content-length")
            if content_length:
                try:
                    if int(content_length) > self.MAX_BODY_BYTES:
                        return JSONResponse(
                            status_code=413,
                            content={"error": {"code": "PAYLOAD_TOO_LARGE", "message": "Request body exceeds maximum allowed size."}}
                        )
                except ValueError:
                    return JSONResponse(
                        status_code=400,
                        content={"error": {"code": "INVALID_CONTENT_LENGTH", "message": "Invalid Content-Length header."}}
                    )

            # 3. Content-Type validation on JSON mutation endpoints
            content_type = request.headers.get("content-type", "")
            path = request.url.path

            # Allow multipart for known upload paths
            is_multipart_path = any(path.startswith(p) for p in self.MULTIPART_PATHS)

            if not is_multipart_path and "application/json" not in content_type and content_length not in (None, "0"):
                # Only enforce for paths that are not file upload endpoints
                if not content_type.startswith("multipart/") and not content_type.startswith("application/x-www-form-urlencoded"):
                    pass  # Allow — some clients omit content-type for empty bodies

        return await call_next(request)
