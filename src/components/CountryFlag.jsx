import React, { useEffect, useState } from "react";
import { Globe, Plane } from "lucide-react";

export const AVAILABLE_FLAG_CODES = new Set([
  "ae", "at", "au", "be", "br", "ca", "ch", "cn", "cz", "de",
  "dk", "eg", "es", "fi", "fr", "gb", "gr", "hk", "id", "in",
  "is", "it", "jo", "jp", "kr", "la", "ma", "mv", "my", "nl",
  "no", "nz", "pe", "pt", "se", "sg", "th", "tr", "tw", "us",
  "vn",
]);

/**
 * Renders a crisp local SVG country flag so display is identical across
 * Windows, macOS, iOS, and Android (avoiding Windows emoji fallback to "JP").
 */
export default function CountryFlag({
  code,
  alt = "",
  className = "",
  iconClassName = "",
  iconSize = 18,
  fallback = "globe",
}) {
  const raw = typeof code === "string" ? code.trim().toLowerCase() : "";
  const normalized = raw === "uk" ? "gb" : raw;
  const hasFlag = Boolean(normalized && AVAILABLE_FLAG_CODES.has(normalized));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [normalized]);

  if (hasFlag && !failed) {
    const base = import.meta.env.BASE_URL || "/";
    return (
      <img
        src={`${base}images/flags/${normalized}.svg`}
        alt={alt}
        className={className}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }

  const FallbackIcon = fallback === "plane" ? Plane : Globe;
  return (
    <FallbackIcon
      size={iconSize}
      className={iconClassName}
      aria-hidden={alt ? undefined : "true"}
      aria-label={alt || undefined}
    />
  );
}
