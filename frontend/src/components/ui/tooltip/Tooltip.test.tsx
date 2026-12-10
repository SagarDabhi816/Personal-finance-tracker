import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Tooltip from "./Tooltip";

describe("Tooltip component", () => {
  it("renders children without tooltip when disabled or empty content", () => {
    const disabledHtml = renderToStaticMarkup(
      <Tooltip content="Sample Tooltip" disabled>
        <span>Hover me</span>
      </Tooltip>,
    );
    expect(disabledHtml).toBe("<span>Hover me</span>");

    const emptyHtml = renderToStaticMarkup(
      <Tooltip content="">
        <span>Hover me</span>
      </Tooltip>,
    );
    expect(emptyHtml).toBe("<span>Hover me</span>");
  });

  it("renders tooltip container and tooltip element with correct role and content", () => {
    const html = renderToStaticMarkup(
      <Tooltip content="Gold MCX (INR/10g)">
        <h3>Gold MCX</h3>
      </Tooltip>,
    );

    expect(html).toContain('role="tooltip"');
    expect(html).toContain("Gold MCX (INR/10g)");
    expect(html).toContain("group/tooltip");
  });

  it("applies correct position and alignment classes", () => {
    const htmlTopStart = renderToStaticMarkup(
      <Tooltip content="Test" position="top" align="start">
        <span>Target</span>
      </Tooltip>,
    );
    expect(htmlTopStart).toContain("bottom-full mb-1.5 left-0");

    const htmlBottomCenter = renderToStaticMarkup(
      <Tooltip content="Test" position="bottom" align="center">
        <span>Target</span>
      </Tooltip>,
    );
    expect(htmlBottomCenter).toContain("top-full mt-1.5 left-1/2 -translate-x-1/2");
  });
});
