const TZ_SUFFIX = /([zZ]|[+-]\d{2}:\d{2}|[+-]\d{4})$/;

const normalizeIsoToUtc = (value: string): string => {
  const trimmed = value.trim().replace(" ", "T");
  const withMillis = trimmed.replace(/\.(\d{3})\d+/, ".$1");
  return TZ_SUFFIX.test(withMillis) ? withMillis : `${withMillis}Z`;
};

export const formatDateBR = (iso: string): string => {
  const normalized = normalizeIsoToUtc(iso);
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};
