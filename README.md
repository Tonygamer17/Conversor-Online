# Conversor Online

Aplicacao web fullstack para conversao de arquivos online.

## Stack

- Backend: FastAPI + SQLAlchemy + SQLite (pronto para PostgreSQL via `DATABASE_URL`)
- Conversao: Pillow, pdf2docx, python-docx
- DOCX -> PDF: LibreOffice headless (`soffice --headless`) no container
- Frontend: React + TypeScript + Vite

## Endpoints

- `GET /health`
- `POST /upload`
- `GET /status/{task_id}`
- `GET /history`
- `GET /download/{file_id}?token=...`
- `POST /download-zip`

## Como rodar

```bash
docker compose up --build
```

Se seu Docker usa o comando antigo, use `docker-compose up --build`.

## Fase 2 entregue

- Upload multiplo com validacao por tipo de conversao
- Background processing com `BackgroundTasks`
- Conversoes implementadas: `pdf_to_docx`, `docx_to_pdf`, `jpg_to_png`, `png_to_jpg`
- Historico de conversoes persistido
- Download individual com token temporario
- Download em lote com ZIP por streaming
- Frontend integrado com upload, progresso e historico

## Logs detalhados (backend)

- Console do container backend: `docker-compose logs -f backend`
- Arquivo de log geral: `backend/logs/backend.log`
- Arquivo de erros: `backend/logs/backend-error.log`
- Rotacao automatica habilitada (5 arquivos de backup)
