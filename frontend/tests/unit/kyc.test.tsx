import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Status from "@/components/kyc/Status";
import Timeline from "@/components/audit/Timeline";
import Workspace from "@/components/staff/Workspace";
it("shows the actual review stage", () => {
  render(<Status stage="Escalated" />);
  expect(screen.getByText("Escalated").className).toContain("red");
});
it("keeps audit entries read only", () => {
  render(
    <Timeline
      history={[
        {
          action: "Return",
          reason: "Check proof",
          actor: "checker",
          at: "2026-01-01",
        },
      ]}
    />,
  );
  expect(screen.getByText("Check proof")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
it("handles permission denial", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 403 }));
  render(<Workspace area="staff" />);
  expect(await screen.findByText("Access denied")).toBeTruthy();
  vi.unstubAllGlobals();
});
