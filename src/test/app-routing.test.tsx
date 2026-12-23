import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";

import { SpringLab } from "@/components/spring-lab/spring-lab";
import { routeTree } from "@/routeTree.gen";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("app", () => {
  it("matches a page for /", () => {
    const matches = createRouter({ routeTree }).matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("renders the bench, controls, curve and code", () => {
    render(<SpringLab />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Spring Lab");
    expect(screen.getByRole("button", { name: "Spring card" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: /Stiffness/ })).toHaveValue(300);
    expect(screen.getByRole("button", { name: /Bouncy/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("linear(0,");
  });

  it("restores safe values from a bad hash", () => {
    window.history.replaceState(null, "", "/#k=99999&c=abc&m=1&p=nope");
    render(<SpringLab />);
    expect(screen.getByRole("spinbutton", { name: /Stiffness/ })).toHaveValue(600);
    expect(screen.getByRole("spinbutton", { name: /Damping/ })).toHaveValue(10);
    expect(screen.getByRole("radio", { name: "Card" })).toBeChecked();
  });

  it("clamps a typed value on Enter, not while typing", () => {
    render(<SpringLab />);
    const field = screen.getByRole("spinbutton", { name: /Stiffness/ });
    fireEvent.change(field, { target: { value: "5" } });
    expect(field).toHaveValue(5);
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field).toHaveValue(20);
    expect(screen.getByRole("button", { name: /Bouncy/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("switches the toggle from the keyboard", () => {
    render(<SpringLab />);
    fireEvent.click(screen.getByRole("radio", { name: "Toggle" }));
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "true");
    act(() => {
      fireEvent.click(toggle, { detail: 0 });
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });
});
