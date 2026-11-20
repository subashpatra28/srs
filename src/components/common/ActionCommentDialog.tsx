import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
    completeActionComment,
    getActionCommentRequest,
    subscribeActionComment,
} from "../../services/actionComment";
import "./ActionCommentDialog.css";

const ActionCommentDialog = () => {
    const request = useSyncExternalStore(subscribeActionComment, getActionCommentRequest);
    const [comment, setComment] = useState("");

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        completeActionComment(comment);
        setComment("");
    };

    if (!request) return null;

    return (
        <div className="action-comment-backdrop">
            <form
                className="action-comment-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="action-comment-title"
                onSubmit={submit}
            >
                <h2 id="action-comment-title">Add a comment</h2>
                <p>Comments are optional and will be included in the action history.</p>
                <label htmlFor="action-comment">Comment (optional)</label>
                <textarea
                    id="action-comment"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    maxLength={2000}
                    rows={4}
                    autoFocus
                />
                <div className="action-comment-actions">
                    <button type="button" className="action-comment-skip" onClick={() => completeActionComment()}>
                        Continue without comment
                    </button>
                    <button type="submit" className="action-comment-submit">
                        Continue
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ActionCommentDialog;
