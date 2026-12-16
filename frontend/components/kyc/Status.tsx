export default function Status({ stage }: { stage: string }) {
  const tone =
    stage === "Approved"
      ? "green"
      : stage === "Rejected" || stage === "Escalated"
        ? "red"
        : stage === "In review"
          ? "blue"
          : stage === "Checker review"
            ? "purple"
            : "amber";
  return <span className={"status " + tone}>{stage}</span>;
}
