"""
RoadLens AI — Document Summarisation Route
Upload scanned government tenders or maintenance records.
Tesseract OCR extracts text, AI summarises it.
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import get_current_user_id
from app.db.session import get_db
from app.services.ai_service import summarise_document

try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False

router = APIRouter(prefix="/documents", tags=["Documents — OCR & AI Summary"])


def _ocr_extract(file_path: str) -> str:
    """Extract text from image or PDF using Tesseract OCR."""
    import os
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":
        if not PYMUPDF_AVAILABLE:
            raise ImportError("PyMuPDF (fitz) is not installed for PDF processing.")
        try:
            import pytesseract
            from PIL import Image
            import io

            doc = fitz.open(file_path)
            pages_text = []
            num_pages = min(3, len(doc))
            for page_num in range(num_pages):
                page = doc[page_num]
                # Scale by 200/72 to get ~200 DPI (72 is default PDF DPI)
                zoom = 200.0 / 72.0
                matrix = fitz.Matrix(zoom, zoom)
                pix = page.get_pixmap(matrix=matrix)
                
                # Convert pixmap to PIL Image
                img_data = pix.tobytes("png")
                img = Image.open(io.BytesIO(img_data))
                
                # Run pytesseract on the rendered page
                text = pytesseract.image_to_string(img, lang="eng")
                pages_text.append(text)
                
            doc.close()
            return "\n\n".join(pages_text)
        except Exception as e:
            return f"[OCR PDF error: {str(e)}]"

    # Existing image-upload path
    try:
        import pytesseract
        from PIL import Image
        img = Image.open(file_path)
        return pytesseract.image_to_string(img, lang="eng")
    except ImportError:
        return "[OCR unavailable — pytesseract not installed]"
    except Exception as e:
        return f"[OCR error: {str(e)}]"


@router.post("/upload-and-summarise")
async def upload_and_summarise(
    doc_type: str = Form("tender", description="tender | maintenance_record | budget_statement"),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """
    Upload a scanned government document (image or PDF page).
    OCR extracts text, AI summarises key facts:
    contractor, amount, scope, timeline, red flags.
    """
    allowed_types = ("image/jpeg", "image/png", "image/webp", "application/pdf")
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, WEBP, or PDF files accepted"
        )

    if file.content_type == "application/pdf" and not PYMUPDF_AVAILABLE:
        raise HTTPException(
            status_code=400,
            detail="PDF processing is currently unavailable. PyMuPDF library is not installed."
        )

    content = await file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")

    upload_dir = Path(settings.UPLOAD_DIR) / "documents"
    upload_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(file.filename).suffix or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    file_path = upload_dir / filename

    with open(file_path, "wb") as f:
        f.write(content)

    # OCR extraction
    extracted_text = _ocr_extract(str(file_path))

    if not extracted_text.strip() or extracted_text.startswith("[OCR"):
        return {
            "file": filename,
            "doc_type": doc_type,
            "extracted_text": extracted_text,
            "summary": "Could not extract text from document. Please upload a clearer scan.",
            "ocr_success": False,
        }

    # AI summarisation
    summary = await summarise_document(extracted_text, doc_type)

    return {
        "file": filename,
        "doc_type": doc_type,
        "extracted_text": extracted_text[:1000] + "..." if len(extracted_text) > 1000 else extracted_text,
        "summary": summary,
        "ocr_success": True,
    }


@router.post("/summarise-text")
async def summarise_raw_text(
    text: str = Form(...),
    doc_type: str = Form("tender"),
    _: int = Depends(get_current_user_id),
):
    """
    Summarise manually pasted government document text.
    Useful when OCR isn't needed (copy-pasted from a portal).
    """
    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Text too short to summarise")
    summary = await summarise_document(text, doc_type)
    return {"doc_type": doc_type, "summary": summary}
