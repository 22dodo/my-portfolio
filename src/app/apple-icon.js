import { ImageResponse } from "next/og";

// Home-screen icon for phones (iOS needs a solid background): orange G on white.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}>
        <svg width="132" height="132" viewBox="0 0 32 32">
          <path d="M25.2 8.3A12 12 0 1 0 28 16H17" fill="none" stroke="#ff5a1f" strokeWidth="5" />
        </svg>
      </div>
    ),
    size
  );
}
