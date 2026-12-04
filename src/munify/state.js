// Munify engagement state.
//
// The engagement is the unit of work: a locked trial balance, a locked chart
// version, adjustments raised against it, review points, and a sign-off chain.
// Everything the views show is derived from those, so nothing is held twice.
import { createContext, useContext, useMemo, useState } from "react";
import {
  ENGAGEMENT, STAGES, TB, ADJUSTMENTS, REVIEW_POINTS, SIGNOFF, openItems,
} from "./data.js";
import { validationSummary } from "./mscoa.js";
import {
  evaluate, PERFORMANCE, POSITION, cashFlow, qaChecks, budgetComparison, changesInNetAssets,
} from "./afs.js";

export const MunifyContext = createContext(null);
export const useMunify = () => useContext(MunifyContext);

export function useMunifyStore() {
  const [adjustments, setAdjustments] = useState(ADJUSTMENTS);
  const [reviewPoints, setReviewPoints] = useState(REVIEW_POINTS);
  const [signoff, setSignoff] = useState(SIGNOFF);
  const [drill, setDrill] = useState(null);   // an AFS line id opened to its TB lines
  // 12 = the annual statements; anything less is an interim run at that
  // period end, from the same engagement and the same ledger.
  const [period, setPeriod] = useState(12);

  // Approve a pending audit adjustment. Posting it is what lets the note it
  // feeds be finalised, which is why the review point clears with it.
  const approveAdjustment = (id) => {
    setAdjustments((a) => a.map((x) => (
      x.id === id
        ? { ...x, status: "posted", approvedBy: "N. Ndaba", at: "19 Aug 2026" }
        : x
    )));
    setReviewPoints((r) => r.map((x) => (
      x.id === "RP-03"
        ? {
            ...x,
            status: "cleared",
            response: "AJE-003 approved and posted. Note 22 finalised on the adjusted figures.",
            clearedBy: "N. Ndaba",
            clearedAt: "19 Aug 2026",
          }
        : x
    )));
  };

  const clearReviewPoint = (id, by = "N. Ndaba") =>
    setReviewPoints((r) => r.map((x) => (
      x.id === id ? { ...x, status: "cleared", clearedBy: by, clearedAt: "19 Aug 2026" } : x
    )));

  const answerReviewPoint = (id, response) =>
    setReviewPoints((r) => r.map((x) => (
      x.id === id ? { ...x, status: "answered", response } : x
    )));

  // Sign in order. The next signature in the chain is the only one that can be
  // given, and a signature locks everything before it.
  const sign = (id) => {
    setSignoff((s) => {
      const i = s.findIndex((x) => x.id === id);
      if (i < 0 || s[i].status === "signed") return s;
      return s.map((x, j) => {
        if (j === i) return { ...x, status: "signed", at: "19 Aug 2026" };
        if (j === i + 1 && x.status === "blocked") return { ...x, status: "waiting" };
        return x;
      });
    });
  };

  const reset = () => {
    setAdjustments(ADJUSTMENTS);
    setReviewPoints(REVIEW_POINTS);
    setSignoff(SIGNOFF);
    setDrill(null);
    setPeriod(12);
  };

  const validation = useMemo(() => validationSummary(TB), []);

  const performance = useMemo(() => evaluate(PERFORMANCE, "amount", period), [period]);
  const position = useMemo(() => evaluate(POSITION, "amount", period), [period]);
  const priorPerformance = useMemo(() => evaluate(PERFORMANCE, "prior"), []);
  const priorPosition = useMemo(() => evaluate(POSITION, "prior"), []);
  const flow = useMemo(() => cashFlow(), []);
  const changes = useMemo(() => changesInNetAssets(), []);
  const qa = useMemo(() => qaChecks(), []);
  const budget = useMemo(() => budgetComparison(), []);

  const pendingAdjustments = adjustments.filter((a) => a.status === "pending");
  const openPoints = reviewPoints.filter((r) => r.status !== "cleared");
  const nextSigner = signoff.find((s) => s.status === "waiting") || null;

  // Progress: the stages recorded as done, plus review once every point is
  // cleared and sign-off once the chain is complete.
  const stages = STAGES.map((s) => {
    if (s.id === "review") {
      const done = openPoints.length === 0;
      return { ...s, done, at: done ? "19 Aug 2026" : null, by: done ? "N. Ndaba" : null };
    }
    if (s.id === "signoff") {
      const done = signoff.every((x) => x.status === "signed");
      return { ...s, done, at: done ? "19 Aug 2026" : null, by: done ? "M. Sebetha" : null };
    }
    if (s.id === "print") {
      return { ...s, done: signoff.every((x) => x.status === "signed") };
    }
    return s;
  });

  const stagesDone = stages.filter((s) => s.done).length;
  const progress = Math.round((stagesDone / stages.length) * 100);
  const current = stages.find((s) => !s.done) || stages[stages.length - 1];

  return useMemo(() => ({
    engagement: ENGAGEMENT,
    stages, stagesDone, progress, current,
    tb: TB, validation,
    adjustments, pendingAdjustments, approveAdjustment,
    reviewPoints, openPoints, clearReviewPoint, answerReviewPoint,
    signoff, nextSigner, sign,
    performance, position, priorPerformance, priorPosition, flow, changes, qa, budget,
    period, setPeriod, interim: period < 12,
    openItems: openItems(),
    drill, setDrill,
    reset,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [adjustments, reviewPoints, signoff, drill, period]);
}
