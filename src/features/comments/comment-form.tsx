"use client";

import type { SerializedError } from "@reduxjs/toolkit";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextareaField } from "@/components/textarea-field";
import { firstFieldErrors } from "@/lib/form-errors";
import { createCommentSchema } from "@/lib/schemas/comments";
import { useAppDispatch } from "@/store/hooks";
import { addComment } from "./comments-slice";

export function CommentForm({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [posting, setPosting] = useState(false);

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
    } catch (error) {
      setFormError(postErrorMessage(error as SerializedError));
    } finally {
      setPosting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={posting} className="space-y-3">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextareaField
          label="Add a comment"
          name="content"
          dir="auto"
          required
          error={fieldError}
          className="min-h-24"
        />
        <button type="submit" className={buttonClasses()}>
          {posting ? "Posting…" : "Post comment"}
        </button>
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
