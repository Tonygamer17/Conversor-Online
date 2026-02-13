from datetime import datetime, timedelta
from secrets import token_urlsafe

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.conversion_history import ConversionHistory, ConversionStatus

SUPPORTED_CONVERSIONS: dict[str, set[str]] = {
    "pdf_to_docx": {".pdf"},
    "docx_to_pdf": {".docx"},
    "jpg_to_png": {".jpg", ".jpeg"},
    "png_to_jpg": {".png"},
}


class ConversionService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create_task(
        self,
        *,
        original_filename: str,
        stored_filename: str,
        conversion_type: str,
        file_size_bytes: int,
        input_file_path: str,
    ) -> ConversionHistory:
        item = ConversionHistory(
            original_filename=original_filename,
            stored_filename=stored_filename,
            conversion_type=conversion_type,
            file_size_bytes=file_size_bytes,
            input_file_path=input_file_path,
            status=ConversionStatus.PENDING,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        return item

    def get_task(self, task_id: str) -> ConversionHistory | None:
        return self.db.get(ConversionHistory, task_id)

    def list_history(self) -> list[ConversionHistory]:
        stmt = select(ConversionHistory).order_by(ConversionHistory.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def set_processing(self, item: ConversionHistory) -> None:
        item.status = ConversionStatus.PROCESSING
        self.db.commit()

    def set_error(self, item: ConversionHistory, error_message: str) -> None:
        item.status = ConversionStatus.ERROR
        item.error_message = error_message[:3000]
        self.db.commit()

    def set_done(self, item: ConversionHistory, output_filename: str, output_file_path: str) -> None:
        item.status = ConversionStatus.DONE
        item.output_filename = output_filename
        item.output_file_path = output_file_path
        item.download_token = token_urlsafe(24)
        item.token_expires_at = datetime.utcnow() + timedelta(minutes=settings.token_ttl_minutes)
        self.db.commit()

    def validate_download_token(self, item: ConversionHistory, token: str | None) -> bool:
        if not token or not item.download_token or token != item.download_token:
            return False
        if not item.token_expires_at:
            return False
        return datetime.utcnow() <= item.token_expires_at
