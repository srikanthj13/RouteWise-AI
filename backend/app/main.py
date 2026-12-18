from fastapi import FastAPI

from app.api.v1.router import api_router
from app.core.config import settings

# Desktop-only ASGI definition exposing route search, recommendation, and itinerary routers
# cleanly without MongoDB, email OTP authentication, CORS web origins, or plaintext uploads.
app = FastAPI(title=settings.app_name, docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "mode": "desktop",
        "storage_backend": settings.storage_backend,
    }
