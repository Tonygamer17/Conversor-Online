import type { ConversionType, ImageAdjustment } from "../services/types";

interface ConversionSelectorProps {
  conversionType: ConversionType;
  imageAdjustment: ImageAdjustment;
  width: string;
  height: string;
  quality: string;
  onConversionTypeChange: (value: ConversionType) => void;
  onImageAdjustmentChange: (value: ImageAdjustment) => void;
  onWidthChange: (value: string) => void;
  onHeightChange: (value: string) => void;
  onQualityChange: (value: string) => void;
}

export function ConversionSelector({
  conversionType,
  imageAdjustment,
  width,
  height,
  quality,
  onConversionTypeChange,
  onImageAdjustmentChange,
  onWidthChange,
  onHeightChange,
  onQualityChange,
}: ConversionSelectorProps) {
  const isImageConversion = conversionType === "jpg_to_png" || conversionType === "png_to_jpg";

  return (
    <div className="conversion-selector">
      <label className="field-label" htmlFor="conversion-type">
        Tipo de conversao
      </label>
      <select
        className="field-control"
        id="conversion-type"
        value={conversionType}
        onChange={(event) => onConversionTypeChange(event.target.value as ConversionType)}
      >
        <optgroup label="Documentos">
          <option value="pdf_to_docx">PDF -&gt; DOCX</option>
          <option value="docx_to_pdf">DOCX -&gt; PDF</option>
        </optgroup>
        <optgroup label="Imagens">
          <option value="png_to_jpg">PNG -&gt; JPG</option>
          <option value="jpg_to_png">JPG -&gt; PNG</option>
        </optgroup>
      </select>

      <label className="field-label" htmlFor="image-adjustment">
        Ajustes de imagem
      </label>
      <select
        className="field-control"
        id="image-adjustment"
        value={imageAdjustment}
        disabled={!isImageConversion}
        onChange={(event) => onImageAdjustmentChange(event.target.value as ImageAdjustment)}
      >
        <option value="none">Sem ajuste</option>
        <option value="resize">Redimensionar</option>
        <option value="compress">Comprimir</option>
      </select>

      {isImageConversion && imageAdjustment === "resize" ? (
        <div className="inline-fields">
          <div>
            <label className="field-label" htmlFor="resize-width">
              Largura
            </label>
            <input
              id="resize-width"
              className="field-control"
              type="number"
              min={1}
              placeholder="Ex.: 1280"
              value={width}
              onChange={(event) => onWidthChange(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="resize-height">
              Altura
            </label>
            <input
              id="resize-height"
              className="field-control"
              type="number"
              min={1}
              placeholder="Ex.: 720"
              value={height}
              onChange={(event) => onHeightChange(event.target.value)}
            />
          </div>
        </div>
      ) : null}

      {isImageConversion && imageAdjustment === "compress" ? (
        <div>
          <label className="field-label" htmlFor="compress-quality">
            Qualidade (1-95)
          </label>
          <input
            id="compress-quality"
            className="field-control"
            type="number"
            min={1}
            max={95}
            placeholder="Ex.: 80"
            value={quality}
            onChange={(event) => onQualityChange(event.target.value)}
          />
        </div>
      ) : null}
    </div>
  );
}
