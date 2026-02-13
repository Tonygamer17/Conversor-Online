import os
import tempfile
import uuid
import zipfile
import logging
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session

from app.converters.file_converter import ConversionError, convert_file, detect_extension
from app.core.config import settings
from app.database import SessionLocal, get_db
from app.models.conversion_history import ConversionHistory, ConversionStatus
from app.schemas.conversion import (
    DownloadZipRequest,
    HistoryItemResponse,
    HistoryListResponse,
    TaskStatusResponse,
    UploadBatchResponse,
    UploadTaskResponse,
)
from app.services.conversion_service import SUPPORTED_CONVERSIONS, ConversionService

router = APIRouter(tags=["conversions"])
logger = logging.getLogger("app.conversions")


def _save_upload(upload_dir: Path, file: UploadFile) -> tuple[str, str, int]:
    extension = detect_extension(file.filename or "")
    stored_name = f"{uuid.uuid4()}{extension}"
    destination = upload_dir / stored_name

    file.file.seek(0)
    content = file.file.read()
    size = len(content)
    if size == 0:
        raise HTTPException(status_code=400, detail=f"Arquivo vazio: {file.filename}")
    if size > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Arquivo excede o limite de {settings.max_file_size_mb}MB: {file.filename}",
        )

    destination.write_bytes(content)
    logger.info("Upload salvo arquivo=%s destino=%s tamanho=%s", file.filename, destination, size)
    return stored_name, str(destination), size


def _build_download_url(item: ConversionHistory) -> str | None:
    if item.status != ConversionStatus.DONE or not item.download_token:
        return None
    return f"/download/{item.id}?token={item.download_token}"


def _process_conversion_task(
    task_id: str,
    conversion_type: str,
    width: int | None,
    height: int | None,
    quality: int | None,
) -> None:
    db = SessionLocal()
    service = ConversionService(db)
    task: ConversionHistory | None = None

    try:
        task = service.get_task(task_id)
        if not task:
            logger.error("Task nao encontrada para processamento task_id=%s", task_id)
            return

        logger.info("Conversao iniciada task_id=%s tipo=%s", task_id, conversion_type)
        service.set_processing(task)
        output_name, output_path = convert_file(
            input_path=task.input_file_path,
            conversion_type=conversion_type,
            output_dir=settings.converted_dir,
            width=width,
            height=height,
            quality=quality,
        )
        service.set_done(task, output_name, output_path)
        logger.info("Conversao concluida task_id=%s output=%s", task_id, output_path)
    except ConversionError as exc:
        if task:
            service.set_error(task, str(exc))
        logger.exception("Erro de conversao task_id=%s", task_id)
    except Exception as exc:  # noqa: BLE001
        if task:
            service.set_error(task, f"Erro inesperado: {exc}")
        logger.exception("Erro inesperado na task task_id=%s", task_id)
    finally:
        db.close()


@router.post("/upload", response_model=UploadBatchResponse)
async def upload_files(
    background_tasks: BackgroundTasks,
    conversion_type: str = Form(...),
    width: int | None = Form(default=None),
    height: int | None = Form(default=None),
    quality: int | None = Form(default=None),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
) -> UploadBatchResponse:
    logger.info("Requisicao upload recebida tipo=%s arquivos=%s", conversion_type, len(files))
    if conversion_type not in SUPPORTED_CONVERSIONS:
        raise HTTPException(status_code=400, detail="Tipo de conversao invalido")
    if not files:
        raise HTTPException(status_code=400, detail="Nenhum arquivo enviado")

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)

    service = ConversionService(db)
    responses: list[UploadTaskResponse] = []
    allowed_exts = SUPPORTED_CONVERSIONS[conversion_type]

    for file in files:
        ext = detect_extension(file.filename or "")
        if ext not in allowed_exts:
            raise HTTPException(
                status_code=400,
                detail=f"Arquivo {file.filename} invalido para {conversion_type}",
            )

        stored_name, input_path, size = _save_upload(upload_dir, file)
        item = service.create_task(
            original_filename=file.filename or stored_name,
            stored_filename=stored_name,
            conversion_type=conversion_type,
            file_size_bytes=size,
            input_file_path=input_path,
        )

        background_tasks.add_task(
            _process_conversion_task,
            item.id,
            conversion_type,
            width,
            height,
            quality,
        )

        responses.append(
            UploadTaskResponse(
                task_id=item.id,
                filename=item.original_filename,
                conversion_type=item.conversion_type,
                status=item.status,
            )
        )

    logger.info("Upload finalizado tarefas=%s", len(responses))

    return UploadBatchResponse(tasks=responses)


@router.get("/status/{task_id}", response_model=TaskStatusResponse)
def get_status(task_id: str, db: Session = Depends(get_db)) -> TaskStatusResponse:
    service = ConversionService(db)
    item = service.get_task(task_id)
    if not item:
        logger.warning("Status solicitado para task inexistente task_id=%s", task_id)
        raise HTTPException(status_code=404, detail="Tarefa nao encontrada")

    return TaskStatusResponse(
        id=item.id,
        filename=item.original_filename,
        conversion_type=item.conversion_type,
        status=item.status,
        created_at=item.created_at,
        updated_at=item.updated_at,
        error_message=item.error_message,
        download_url=_build_download_url(item),
    )


@router.get("/history", response_model=HistoryListResponse)
def get_history(db: Session = Depends(get_db)) -> HistoryListResponse:
    service = ConversionService(db)
    items = service.list_history()
    mapped = [
        HistoryItemResponse(
            id=item.id,
            filename=item.original_filename,
            conversion_type=item.conversion_type,
            status=item.status,
            created_at=item.created_at,
            download_url=_build_download_url(item),
        )
        for item in items
    ]
    logger.info("Historico solicitado total=%s", len(mapped))
    return HistoryListResponse(items=mapped, total=len(mapped))


@router.get("/download/{file_id}")
def download_file(
    file_id: str,
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    service = ConversionService(db)
    item = service.get_task(file_id)
    if not item:
        logger.warning("Download solicitado para arquivo inexistente file_id=%s", file_id)
        raise HTTPException(status_code=404, detail="Arquivo nao encontrado")
    if item.status != ConversionStatus.DONE or not item.output_file_path:
        raise HTTPException(status_code=400, detail="Arquivo ainda nao esta pronto")
    if not service.validate_download_token(item, token):
        raise HTTPException(status_code=403, detail="Link temporario invalido ou expirado")

    path = Path(item.output_file_path)
    if not path.exists():
        logger.error("Arquivo convertido ausente file_id=%s path=%s", file_id, path)
        raise HTTPException(status_code=404, detail="Arquivo convertido nao encontrado")

    logger.info("Download individual liberado file_id=%s arquivo=%s", file_id, path.name)

    return FileResponse(path=path, filename=item.output_filename or path.name, media_type="application/octet-stream")


def _stream_temp_file(temp_path: str, chunk_size: int = 1024 * 1024):
    try:
        with open(temp_path, "rb") as temp_file:
            while True:
                chunk = temp_file.read(chunk_size)
                if not chunk:
                    break
                yield chunk
    finally:
        try:
            os.remove(temp_path)
        except FileNotFoundError:
            pass


@router.post("/download-zip")
def download_zip(payload: DownloadZipRequest, db: Session = Depends(get_db)):
    tasks = db.query(ConversionHistory).filter(ConversionHistory.id.in_(payload.file_ids)).all()
    ready = [task for task in tasks if task.status == ConversionStatus.DONE and task.output_file_path]
    if not ready:
        logger.warning("Download ZIP sem arquivos concluidos ids=%s", payload.file_ids)
        raise HTTPException(status_code=400, detail="Nenhum arquivo concluido para compactar")

    tmp = tempfile.NamedTemporaryFile(suffix=".zip", delete=False)
    temp_path = tmp.name
    tmp.close()

    with zipfile.ZipFile(temp_path, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for task in ready:
            path = Path(task.output_file_path or "")
            if path.exists():
                zf.write(path, arcname=task.output_filename or path.name)

    logger.info("ZIP gerado arquivos=%s temp_path=%s", len(ready), temp_path)
    headers = {"Content-Disposition": 'attachment; filename="conversoes.zip"'}
    return StreamingResponse(_stream_temp_file(temp_path), media_type="application/zip", headers=headers)
