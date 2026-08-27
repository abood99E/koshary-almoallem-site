import { ImageResponse } from "next/og";

export const runtime = "nodejs";

const ALLOWED_SIZES = [192, 512] as const;

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ size: string }> }
) {
  const { size: sizeParam } = await ctx.params;
  const requested = Number(sizeParam);
  const size = (ALLOWED_SIZES as readonly number[]).includes(requested) ? requested : 192;
  const pad = Math.round(size * 0.16);

  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f2148",
        }}
      >
        <div
          style={{
            width: size - pad * 2,
            height: size - pad * 2,
            borderRadius: "50%",
            border: `${Math.max(2, Math.round(size * 0.02))}px solid #ffffff`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Simplified tooth silhouette built from basic shapes, rendered
              reliably by Satori without relying on complex SVG paths. */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: size * 0.34,
                height: size * 0.3,
                background: "#ffffff",
                borderRadius: "45% 45% 50% 50%",
              }}
            />
            <div style={{ display: "flex", marginTop: -size * 0.02 }}>
              <div
                style={{
                  width: size * 0.13,
                  height: size * 0.14,
                  background: "#ffffff",
                  borderRadius: "0 0 50% 50%",
                  marginInlineEnd: size * 0.02,
                }}
              />
              <div
                style={{
                  width: size * 0.13,
                  height: size * 0.11,
                  background: "#ffffff",
                  borderRadius: "0 0 50% 50%",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}
