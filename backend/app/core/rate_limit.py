import time
from collections import defaultdict
from fastapi import Request, HTTPException, status

# In-memory sliding window rate limiter fallback
_request_counts = defaultdict(list)

def check_rate_limit(key: str, max_requests: int = 60, window_seconds: int = 60):
    now = time.time()
    timestamps = _request_counts[key]
    
    # Remove older timestamps outside window
    _request_counts[key] = [ts for ts in timestamps if now - ts < window_seconds]
    
    if len(_request_counts[key]) >= max_requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please try again later.",
            headers={"Retry-After": str(window_seconds)}
        )
    _request_counts[key].append(now)

async def rate_limit_middleware(request: Request, max_requests: int = 100, window_seconds: int = 60):
    client_ip = request.client.host if request.client else "unknown"
    path = request.url.path
    key = f"{client_ip}:{path}"
    check_rate_limit(key, max_requests, window_seconds)
