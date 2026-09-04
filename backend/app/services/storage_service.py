import os
import uuid
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

class StorageService:
    def __init__(self):
        self.backend = settings.STORAGE_BACKEND
        self.local_dir = settings.STORAGE_LOCAL_DIR
        if self.backend == "local":
            os.makedirs(self.local_dir, exist_ok=True)

    async def save_file(self, upload_file: UploadFile, allowed_extensions: list = None) -> tuple[str, int]:
        # Validate filename
        filename = upload_file.filename or "audio.wav"
        ext = os.path.splitext(filename)[1].lower()

        if allowed_extensions and ext not in allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file extension {ext}. Allowed: {allowed_extensions}"
            )

        unique_filename = f"{uuid.uuid4()}{ext}"
        target_path = os.path.join(self.local_dir, unique_filename)

        file_size = 0
        with open(target_path, "wb") as f:
            while chunk := await upload_file.read(1024 * 64):
                file_size += len(chunk)
                if file_size > 25 * 1024 * 1024:  # 25MB max
                    f.close()
                    os.remove(target_path)
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="File exceeds maximum allowable size of 25MB."
                    )
                f.write(chunk)

        # Reset cursor for downstream inspection
        await upload_file.seek(0)
        return target_path, file_size

    def get_file_path(self, relative_or_absolute_path: str) -> str:
        if os.path.isabs(relative_or_absolute_path):
            return relative_or_absolute_path
        return os.path.join(self.local_dir, relative_or_absolute_path)

storage_service = StorageService()
