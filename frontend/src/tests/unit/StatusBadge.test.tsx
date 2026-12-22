import { render, screen } from "@testing-library/react";
import { StatusBadge } from "../../shared/components/ui/StatusBadge/StatusBadge";

describe("StatusBadge", () => {
    it("renders mapped label and variant for PENDING", () => {
        render(<StatusBadge status="PENDING" />);

        const badge = screen.getByText("Pending");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-pending");
    });

    it("renders mapped label and variant for ACTIVE", () => {
        render(<StatusBadge status="ACTIVE" />);

        const badge = screen.getByText("Active");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-verified");
    });

    it("normalizes status with whitespace and lowercase", () => {
        render(<StatusBadge status="  in_progress  " />);

        const badge = screen.getByText("In Progress");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-warning");
    });

    it("allows custom label, variant, and className to override mapped values", () => {
        render(
            <StatusBadge
                status="PENDING"
                label="Custom Label"
                variant="danger"
                className="extra-class"
            />
        );

        const badge = screen.getByText("Custom Label");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-danger", "extra-class");
    });

    it("falls back to secondary variant and raw status label for unknown status", () => {
        render(<StatusBadge status="CUSTOM_STATE" />);

        const badge = screen.getByText("CUSTOM_STATE");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-secondary");
    });

    it("renders without status", () => {
        const { container } = render(<StatusBadge />);

        const badge = container.querySelector("span.badge");
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveClass("badge", "badge-secondary");
        expect(badge).toHaveTextContent("");
    });

    it("renders mapped icon and omits icon when icon prop is empty string", () => {
        const { container, rerender } = render(<StatusBadge status="ACTIVE" />);

        expect(container.querySelector("i.fas.fa-check-circle")).toBeInTheDocument();

        rerender(<StatusBadge status="ACTIVE" icon="" />);

        expect(container.querySelector("i")).not.toBeInTheDocument();
    });

});
