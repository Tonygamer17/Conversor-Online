from datetime import datetime

from pydantic import BaseModel, Field

from app.models.conversion_history import ConversionStatus


class UploadTaskResponse(BaseModel):
    task_id: str
    filename: str
    conversion_type: str
    status: ConversionStatus


class UploadBatchResponse(BaseModel):
    tasks: list[UploadTaskResponse]


class TaskStatusResponse(BaseModel):
    id: str
    filename: str
    conversion_type: str
    status: ConversionStatus
    created_at: datetime
    updated_at: datetime
    error_message: str | None = None
    download_url: str | None = None


class HistoryItemResponse(BaseModel):
    id: str
    filename: str
    conversion_type: str
    status: ConversionStatus
    created_at: datetime
    download_url: str | None = None


class HistoryListResponse(BaseModel):
    items: list[HistoryItemResponse]
    total: int


class DownloadZipRequest(BaseModel):
    file_ids: list[str] = Field(min_length=1)
