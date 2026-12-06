import { apiUrl, getAuthHeaders } from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";

export { getErrorMessage };

async function requestJSON<T = unknown>(
  url: string,
  init: RequestInit,
): Promise<T> {
  const response = await fetch(apiUrl(url), init);
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      payload?.error || payload?.message || `HTTP ${response.status}`,
    );
  }

  return payload as T;
}

export async function getJSON<T = unknown>(url: string) {
  return requestJSON<T>(url, {
    method: "GET",
    headers: { ...getAuthHeaders() },
  });
}

export async function postJSON<T = unknown>(
  url: string,
  body: Record<string, unknown>,
) {
  return requestJSON<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(body),
  });
}

export function formatTime(dateIso: string, locale: string) {
  return new Date(dateIso).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(dateIso: string | null, locale: string) {
  if (!dateIso) return "—";
  return new Date(dateIso).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatNumericDate(dateIso: string | null, locale: string) {
  if (!dateIso) return "—";
  return new Date(dateIso).toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function initialFromName(value: string | null | undefined) {
  const clean = value?.trim();
  if (!clean) return "U";
  return clean[0]?.toUpperCase() || "U";
}

export function initialsFromName(value: string | null | undefined) {
  const clean = value?.trim();
  if (!clean) return "U";

  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join("").toUpperCase();
  }

  return parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0] || "")
    .join("")
    .toUpperCase();
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = value.charCodeAt(index) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function buildFallbackAvatar(displayName: string) {
  // A monochrome ramp with one teal pair, matching lib/task-colors.ts.
  const palette = [
    ["#18181b", "#52525b"],
    ["#27272a", "#71717a"],
    ["#3f3f46", "#8a8a93"],
    ["#52525b", "#a1a1aa"],
    ["#6b6b73", "#b4b4bb"],
    ["#00697d", "#0097b2"],
  ];
  const safeName = displayName?.trim() || "User";
  const [startColor, endColor] = palette[hashString(safeName) % palette.length];
  const initials = initialsFromName(safeName);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" fill="none">
      <defs>
        <linearGradient id="g" x1="8" y1="8" x2="88" y2="88" gradientUnits="userSpaceOnUse">
          <stop stop-color="${startColor}" />
          <stop offset="1" stop-color="${endColor}" />
        </linearGradient>
      </defs>
      <rect width="96" height="96" rx="24" fill="url(#g)" />
      <circle cx="74" cy="22" r="10" fill="white" fill-opacity="0.16" />
      <circle cx="24" cy="78" r="14" fill="white" fill-opacity="0.12" />
      <text
        x="48"
        y="55"
        text-anchor="middle"
        font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        font-size="30"
        font-weight="800"
        fill="white"
      >
        ${initials}
      </text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
