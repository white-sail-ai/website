"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { downloadText, useDraft } from "../labs/kit";
import { useProgress } from "../progress/ProgressProvider";
import { certificateStatus } from "@/lib/course/progress/selectors";
import { canvasBlob, canvasToPdf, drawCertificate } from "./draw";
import styles from "./Certificate.module.css";

type Props = {
  courseTitle: string;
  organization: string;
  detail: string;
  url: string;
};

const fileSafe = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase() || "certificate";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The certificate: locked (with a sample and what's left) until every lesson in Modules 1-9 is done and
 * their quizzes are passed; then the learner types a name and downloads it as PNG or PDF.
 */
export function Certificate({ courseTitle, organization, detail, url }: Props) {
  const { progress, index, ready, actions } = useProgress();
  const [name, setName] = useDraft("certificate-name");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameId = useId();
  const [busy, setBusy] = useState<"" | "png" | "pdf">("");
  // Today, for the sample before the certificate is earned (earning it records the real date).
  const [now] = useState(() => Date.now());
  const status = certificateStatus(index, progress);
  const eligible = ready && status.eligible;
  const earned = progress.certificate?.earnedAt;

  useEffect(() => {
    if (eligible && !earned) void actions.markCertificateEarned();
  }, [eligible, earned, actions]);

  const date = new Date(earned ?? now).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const shownName = eligible ? name.trim() || "Your name" : "Your name";

  useEffect(() => {
    if (!ready || !canvasRef.current) return;
    void drawCertificate(canvasRef.current, {
      name: shownName,
      courseTitle,
      organization,
      date,
      detail,
      url: url.replace(/^https?:\/\//, ""),
      sample: !eligible,
    });
  }, [ready, shownName, courseTitle, organization, date, detail, url, eligible]);

  const download = async (kind: "png" | "pdf") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(kind);
    try {
      const base = `${fileSafe(courseTitle)}-${fileSafe(name)}`;
      if (kind === "png") save(await canvasBlob(canvas, "image/png"), `${base}.png`);
      else save(await canvasToPdf(canvas, `${courseTitle}: ${name.trim()}`), `${base}.pdf`);
    } finally {
      setBusy("");
    }
  };

  const issued = new Date(earned ?? now);
  const linkedIn =
    "https://www.linkedin.com/profile/add?" +
    new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: courseTitle,
      organizationName: organization,
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certUrl: url,
    }).toString();

  if (!ready) return <p className={styles.note}>Checking your progress…</p>;

  return (
    <div className={styles.wrap}>
      {eligible ? (
        <div className={styles.panel}>
          <h2 className={styles.title}>You&apos;ve earned it. Congratulations.</h2>
          <p>Type your name as you want it to appear, then download the certificate. It&apos;s drawn in your browser; nothing is sent anywhere.</p>
          <div className={styles.field}>
            <label htmlFor={nameId}>Your name</label>
            <input
              id={nameId}
              className={styles.input}
              value={name}
              maxLength={80}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className={styles.actions}>
            <button type="button" className="button button-primary" disabled={!name.trim() || busy !== ""} onClick={() => download("png")}>
              {busy === "png" ? "Preparing…" : "Download PNG"}
            </button>
            <button type="button" className="button button-ghost" disabled={!name.trim() || busy !== ""} onClick={() => download("pdf")}>
              {busy === "pdf" ? "Preparing…" : "Download PDF"}
            </button>
            <a href={linkedIn} className={styles.link} target="_blank" rel="noopener noreferrer">
              Add to LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          {!name.trim() && <p className={styles.note}>Enter your name to enable the downloads.</p>}
        </div>
      ) : (
        <div className={styles.panel}>
          <h2 className={styles.title}>Not unlocked yet</h2>
          <p>
            The certificate unlocks when every lesson in Modules 1 to 9 is marked complete and all nine module quizzes are passed. Labs
            and the capstone are encouraged but not required. Here&apos;s what&apos;s left:
          </p>
          <ul className={styles.missing}>
            {status.missing.map((m) => {
              const mod = index.modules.find((x) => x.id === m.module)!;
              const bits = [
                m.lessons > 0 && `${m.lessons} ${m.lessons === 1 ? "lesson" : "lessons"} to complete`,
                m.quiz && (mod.hasQuiz ? "quiz not passed" : "quiz coming soon"),
              ].filter(Boolean);
              return (
                <li key={m.module}>
                  <Link href={`/learn/${m.module}`}>
                    Module {mod.number}: {m.title}
                  </Link>
                  : {bits.join(", ")}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <figure className={styles.figure}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          role="img"
          aria-label={`${eligible ? "Your certificate" : "Sample certificate"}: ${organization} certifies that ${shownName} has completed ${courseTitle}, ${date}. Not independently verified.`}
        />
        <figcaption className={styles.note}>
          {eligible ? "Preview of your certificate." : "A sample: yours will carry your name and completion date."} Completion is
          recorded in your browser, so the certificate is not independently verified and has no ID to check.
        </figcaption>
      </figure>

      {eligible && (
        <p className={styles.note}>
          Prefer a text record?{" "}
          <button
            type="button"
            className={styles.linkButton}
            onClick={() =>
              downloadText(
                `${fileSafe(courseTitle)}-completion.md`,
                `# ${courseTitle}\n\n${name.trim() || "(name)"} completed the course on ${date}.\n\nIssued by ${organization}. Self-reported completion, not independently verified.\n\n${url}\n`,
              )
            }
          >
            Download a Markdown summary
          </button>
          .
        </p>
      )}
    </div>
  );
}
