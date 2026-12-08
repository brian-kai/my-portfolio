import { ImageResponse } from "next/og";
import { shareImage } from "./site-config";

export const ogImageSize = { width: shareImage.width, height: shareImage.height };
export const ogImageContentType = shareImage.type;
export const ogImageAlt = shareImage.alt;

const tags = ["LLM Fine-tuning", "NLP Research", "Workflow Automation"];

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#09090b",
          backgroundImage:
            "radial-gradient(circle at 18% 12%, rgba(52,211,153,0.18) 0%, rgba(52,211,153,0) 36%), radial-gradient(circle at 86% 10%, rgba(245,196,81,0.14) 0%, rgba(245,196,81,0) 30%)",
          borderTop: "2px solid rgba(52,211,153,0.45)",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#34d399",
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 9999,
              backgroundColor: "#34d399",
            }}
          />
          <span>Kevin Huang · Kai-Chun Huang</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 84,
              fontWeight: 800,
              letterSpacing: -2,
              color: "#f4f4f5",
              lineHeight: 1.08,
            }}
          >
            NLP / LLM AI Engineer
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontSize: 30,
              lineHeight: 1.4,
              color: "#a1a1aa",
              maxWidth: 920,
            }}
          >
            LLM fine-tuning, NLP research, and AI workflow automation — from
            papers to systems running in production.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {tags.map((tag, index) => {
            const isAmber = index === tags.length - 1;
            return (
              <div
                key={tag}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 22px",
                  borderRadius: 10,
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#f4f4f5",
                  border: isAmber
                    ? "1px solid rgba(245,196,81,0.42)"
                    : "1px solid rgba(52,211,153,0.34)",
                  backgroundColor: "#121215",
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 9999,
                    backgroundColor: isAmber ? "#f5c451" : "#34d399",
                  }}
                />
                <span>{tag}</span>
              </div>
            );
          })}
        </div>
      </div>
    ),
    ogImageSize,
  );
}
