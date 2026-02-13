import enum
from datetime import datetime
from uuid import uuid4

from sqlalchemy import DateTime, Enum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ConversionStatus(str, enum.Enum):
    PENDING = "pendente"
    PROCESSING = "processando"
    DONE = "concluido"
    ERROR = "erro"


class ConversionHistory(Base):
    __tablename__ = "conversion_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    conversion_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[ConversionStatus] = mapped_column(
        Enum(ConversionStatus, name="conversion_status"), default=ConversionStatus.PENDING, nullable=False
    )
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    input_file_path: Mapped[str] = mapped_column(String(600), nullable=False)
    output_file_path: Mapped[str | None] = mapped_column(String(600), nullable=True)
    output_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    download_token: Mapped[str | None] = mapped_column(String(120), nullable=True)
    token_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )
