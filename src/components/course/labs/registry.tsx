"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { LabKey } from "./keys";
import styles from "./Lab.module.css";

/** Props every interactive lab receives. */
export type LabProps = { module: string };

const Loading = () => (
  <div className={styles.loading} role="status">
    Loading the lab…
  </div>
);

// Each lab loads only on its own page, in the browser (labs read and write this browser's storage).
const LABS: Record<LabKey, ComponentType<LabProps>> = {
  "money-flow-map": dynamic(() => import("./m01/MoneyFlowMap"), { ssr: false, loading: Loading }),
  "order-book": dynamic(() => import("./m02/OrderBookSimulator"), { ssr: false, loading: Loading }),
  "break-the-ledger": dynamic(() => import("./m03/BreakTheLedger"), { ssr: false, loading: Loading }),
  "dcf-explorer": dynamic(() => import("./m04/DcfExplorer"), { ssr: false, loading: Loading }),
  "frontier-explorer": dynamic(() => import("./m05/FrontierExplorer"), { ssr: false, loading: Loading }),
  "rate-slider": dynamic(() => import("./m06/RateSlider"), { ssr: false, loading: Loading }),
  "option-payoff": dynamic(() => import("./m07/OptionPayoffBuilder"), { ssr: false, loading: Loading }),
  "five-investors": dynamic(() => import("./m08/FiveInvestors"), { ssr: false, loading: Loading }),
  "memo-template": dynamic(() => import("./m10/MemoTemplate"), { ssr: false, loading: Loading }),
};

export function InteractiveLab({ name, module }: { name: LabKey; module: string }) {
  const Lab = LABS[name];
  return <Lab module={module} />;
}
