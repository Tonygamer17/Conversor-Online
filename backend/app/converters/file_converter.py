import subprocess
from pathlib import Path

from PIL import Image
from pdf2docx import Converter


class ConversionError(RuntimeError):
    pass


def _ensure_file(path: Path) -> None:
    if not path.exists() or not path.is_file():
        raise ConversionError(f"Arquivo de saida nao encontrado: {path}")


def _image_convert(
    input_path: Path,
    output_path: Path,
    image_format: str,
    width: int | None,
    height: int | None,
    quality: int | None,
) -> Path:
    with Image.open(input_path) as img:
        img = img.convert("RGB")
        if width or height:
            current_w, current_h = img.size
            target_w = width if width and width > 0 else current_w
            target_h = height if height and height > 0 else current_h
            img = img.resize((target_w, target_h))

        save_kwargs: dict[str, object] = {}
        if image_format == "JPEG":
            save_kwargs["quality"] = quality if quality and 1 <= quality <= 95 else 85
            save_kwargs["optimize"] = True

        img.save(output_path, format=image_format, **save_kwargs)

    _ensure_file(output_path)
    return output_path


def convert_file(
    *,
    input_path: str,
    conversion_type: str,
    output_dir: str,
    width: int | None,
    height: int | None,
    quality: int | None,
) -> tuple[str, str]:
    src = Path(input_path)
    base_name = src.stem
    output_base = Path(output_dir)
    output_base.mkdir(parents=True, exist_ok=True)

    if conversion_type == "pdf_to_docx":
        output_name = f"{base_name}.docx"
        output_path = output_base / output_name
        cv = Converter(str(src))
        try:
            cv.convert(str(output_path), start=0, end=None)
        finally:
            cv.close()
        _ensure_file(output_path)
        return output_name, str(output_path)

    if conversion_type == "docx_to_pdf":
        expected_name = f"{base_name}.pdf"
        output_path = output_base / expected_name
        command = [
            "soffice",
            "--headless",
            "--convert-to",
            "pdf",
            "--outdir",
            str(output_base),
            str(src),
        ]
        result = subprocess.run(command, capture_output=True, text=True)
        if result.returncode != 0:
            raise ConversionError(result.stderr.strip() or "Falha no LibreOffice headless")
        _ensure_file(output_path)
        return expected_name, str(output_path)

    if conversion_type == "jpg_to_png":
        output_name = f"{base_name}.png"
        output_path = output_base / output_name
        _image_convert(src, output_path, "PNG", width, height, quality)
        return output_name, str(output_path)

    if conversion_type == "png_to_jpg":
        output_name = f"{base_name}.jpg"
        output_path = output_base / output_name
        _image_convert(src, output_path, "JPEG", width, height, quality)
        return output_name, str(output_path)

    raise ConversionError(f"Tipo de conversao nao suportado: {conversion_type}")


def detect_extension(filename: str) -> str:
    return Path(filename).suffix.lower()
