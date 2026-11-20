import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ActionCommentDialog from "../components/common/ActionCommentDialog";
import { requestActionComment } from "../services/actionComment";

describe("ActionCommentDialog", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("resolves with the entered optional comment", async () => {
        render(<ActionCommentDialog />);
        let commentRequest!: Promise<string | undefined>;
        act(() => {
            commentRequest = requestActionComment();
        });

        fireEvent.change(await screen.findByLabelText("Comment (optional)"), {
            target: { value: "Approved after review" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        await expect(commentRequest).resolves.toBe("Approved after review");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("allows continuing without a comment", async () => {
        render(<ActionCommentDialog />);
        let commentRequest!: Promise<string | undefined>;
        act(() => {
            commentRequest = requestActionComment();
        });

        fireEvent.click(await screen.findByRole("button", { name: "Continue without comment" }));

        await expect(commentRequest).resolves.toBeUndefined();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
