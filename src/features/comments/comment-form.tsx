"use client";

import type { SerializedError } from "@reduxjs/toolkit";
import { useState, type FormEvent } from "react";
import { Avatar } from "@/components/avatar";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { BusyLabel } from "@/components/spinner";
import { TextareaField } from "@/components/textarea-field";
import { firstFieldErrors } from "@/lib/form-errors";
import { createCommentSchema } from "@/lib/schemas/comments";
import { useAppDispatch } from "@/store/hooks";
import { addComment } from "./comments-slice";

type CommentFormProps = { postId: string; userName: string };

// Who's writing, then a soft box to write in.
export function CommentForm({ postId, userName }: CommentFormProps) {
  const dispatch = useAppDispatch();
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [posting, setPosting] = useState(false);
  // Post stays off until there's something to post. Spaces alone don't
  // count; the API rejects those anyway.
  const [empty, setEmpty] = useState(true);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setFormError(undefined);

    const result = createCommentSchema.safeParse(
      Object.fromEntries(new FormData(form)),
    );
    if (!result.success) {
      setFieldError(firstFieldErrors(result.error).content);
      return;
    }
    setFieldError(undefined);

    setPosting(true);
    try {
      await dispatch(addComment({ postId, ...result.data })).unwrap();
      form.reset();
      setEmpty(true);
    } catch (error) {
      setFormError(postErrorMessage(error as SerializedError));
    } finally {
      setPosting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={posting} className="space-y-3">
        <div className="flex items-center gap-3">
          <Avatar name={userName} />
          <span className="font-bold">{userName}</span>
        </div>
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextareaField
          label="Add a comment"
          hideLabel
          look="filled"
          placeholder="What are your thoughts?"
          name="content"
          dir="auto"
          required
          error={fieldError}
          className="min-h-24 resize-y leading-relaxed"
          onChange={(event) => setEmpty(event.target.value.trim() === "")}
        />
        <div className="flex justify-end">
          <button type="submit" disabled={empty} className={buttonClasses()}>
            {posting ? <BusyLabel>Posting</BusyLabel> : "Post comment"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function postErrorMessage({ code, message }: SerializedError) {
  // Signing in again in another tab sets a new cookie, so the comment can
  // still be posted from here without typing it again.
  if (code === "UNAUTHORIZED") {
    return "You've been signed out. Log in again in another tab, then post. Your comment is still here.";
  }
  return message ?? "Something went wrong. Please try again.";
}
