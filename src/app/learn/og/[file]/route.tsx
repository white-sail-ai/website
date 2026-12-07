import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getCourse, getModule, getModules } from "@/lib/course/content";
import { site } from "@/lib/site";

// Social images for the course: /learn/og/course.png and /learn/og/<module>.png, drawn at build time.
// A route handler rather than opengraph-image.tsx so the static export writes real .png files.

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ["course", ...getModules().map((m) => m.id)].map((id) => ({ file: `${id}.png` }));
}

const font = (name: string) => fs.readFileSync(path.join(process.cwd(), "src/app/learn/og/_fonts", name));

const NAVY = "#1a3263";
const CREAM = "#fcf7f3";
const AMBER = "#fab95b";

export async function GET(_request: Request, { params }: RouteContext<"/learn/og/[file]">) {
  const id = (await params).file.replace(/\.png$/, "");
  const course = getCourse();
  const m = id === "course" ? null : getModule(id);
  const kicker = m ? `Module ${m.number} · ${m.hours} ${m.hours === 1 ? "hour" : "hours"}` : `Free course · about ${course.totalHours} hours`;
  const title = m ? m.title : course.title;
  const sub = m ? m.coreQuestion : course.tagline;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: NAVY, color: CREAM, padding: "64px 72px", fontFamily: "Zen" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg viewBox="122 116 382 390" width="46" height="47">
            <path
              fill={CREAM}
              d="M457.192 481.78C500.075 352.231 497.886 271.239 468.271 145.981C465.039 132.31 446.892 129.636 439.289 141.567C352.657 277.505 282.146 357.897 146.558 462.131C134.311 471.546 140.577 491.299 155.948 491.374L441.868 492.778C448.786 492.812 455.012 488.367 457.192 481.78Z"
            />
          </svg>
          <div style={{ fontFamily: "Cormorant", fontSize: 34, letterSpacing: "0.14em", textTransform: "uppercase" }}>{site.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, color: AMBER, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            {kicker}
            <div style={{ width: 120, height: 3, background: AMBER }} />
          </div>
          <div style={{ fontSize: title.length > 40 ? 64 : 76, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginTop: 18, maxWidth: 1000 }}>
            {title}
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: 22, maxWidth: 980, opacity: 0.88 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 44, paddingTop: 22, borderTop: `2px solid rgba(252, 247, 243, 0.35)`, fontSize: 24 }}>
          <div>{m ? course.title : "For engineers · 10 modules · labs and notebooks"}</div>
          <div>white-sail.ai/learn</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Zen", data: font("zen-400-latin.ttf"), weight: 400, style: "normal" },
        { name: "Zen", data: font("zen-700-latin.ttf"), weight: 700, style: "normal" },
        { name: "Cormorant", data: font("cormorant-600-latin.ttf"), weight: 600, style: "normal" },
      ],
    },
  );
}
