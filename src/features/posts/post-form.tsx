"use client";

import type { SerializedError } from "@reduxjs/toolkit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { BusyLabel } from "@/components/spinner";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { firstFieldErrors } from "@/lib/form-errors";
import {
  createPostSchema,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/lib/schemas/posts";
import { useAppDispatch } from "@/store/hooks";
import { CategoryPicker } from "./category-picker";
import { createPost, updatePost } from "./posts-slice";
import type { Post } from "./types";

type EditablePost = Pick<
  Post,
  "id" | "slug" | "title" | "content" | "category"
>;

type PostFormProps = {
  /** The post to edit. Leave it out to write a new one. */
  post?: EditablePost;
};

export function PostForm({ post }: PostFormProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof CreatePostInput, string>>
  >({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const justSaved = useRef(false);

  useWarnBeforeLeaving(dirty && !submitting);

  // Next keeps this page mounted but hidden after the user leaves it, so Back
  // can show an unsaved draft as it was. Once the post is saved, though, the
  // next visit should get a fresh form, not the sent one stuck on "Saving".
  useLayoutEffect(() => {
    const form = formRef.current;
    return () => {
      if (!justSaved.current) return;
      justSaved.current = false;
      form?.reset();
      setSubmitting(false);
      setDirty(false);
    };
  }, []);

  const label = post
    ? { idle: "Save changes", busy: "Saving" }
    : { idle: "Publish", busy: "Publishing" };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const result = createPostSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      return;
    }
    setFieldErrors({});

    const changes = post ? changedFields(post, result.data) : result.data;
    if (post && Object.keys(changes).length === 0) {
      router.push(`/posts/${post.slug}`);
      return;
    }

    setSubmitting(true);
    try {
      const saved = post
        ? await dispatch(updatePost({ id: post.id, changes })).unwrap()
        : await dispatch(createPost(result.data)).unwrap();
      justSaved.current = true;
      // replace, so Back doesn't return to a form that was already sent.
      router.replace(`/posts/${saved.slug}`);
      // The browser keeps a copy of the post page from before the edit, and
      // nothing tells it the API changed the post: only Server Actions can
      // clear that copy. Without this, the old title shows after saving.
      router.refresh();
    } catch (error) {
      setFormError(saveErrorMessage(error as SerializedError));
      setSubmitting(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onChange={() => setDirty(true)}
      noValidate
    >
      <fieldset disabled={submitting}>
        {/* A slim bar with Publish that stays in view, then the title and
            the story straight on the page, so writing looks like reading. */}
        <div className="sticky top-16 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-line bg-page/90 px-4 py-3 backdrop-blur">
          <h1 className="text-sm font-bold text-muted">
            {post ? "Edit post" : "New post"}
          </h1>
          <div className="flex items-center gap-1">
            <Link
              href={post ? `/posts/${post.slug}` : "/"}
              className={buttonClasses("ghost")}
            >
              Cancel
            </Link>
            <button type="submit" className={buttonClasses()}>
              {submitting ? <BusyLabel>{label.busy}</BusyLabel> : label.idle}
            </button>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {formError && <FormAlert>{formError}</FormAlert>}
          <TextField
            label="Title"
            hideLabel
            look="bare"
            placeholder="Title"
            name="title"
            defaultValue={post?.title}
            dir="auto"
            required
            error={fieldErrors.title}
            className="text-3xl/tight font-extrabold tracking-tight sm:text-4xl/tight"
          />
          <CategoryPicker
            defaultValue={post?.category}
            error={fieldErrors.category}
          />
          <TextareaField
            label="Content"
            hideLabel
            look="bare"
            placeholder="Tell your story…"
            name="content"
            defaultValue={post?.content}
            hint="Plain text. Leave a blank line between paragraphs."
            dir="auto"
            required
            error={fieldErrors.content}
            className="field-sizing-content min-h-48 resize-none text-lg/8"
          />
        </div>
      </fieldset>
    </form>
  );
}

// Only what changed is sent, which is what PATCH is for.
function changedFields(
  post: EditablePost,
  input: CreatePostInput,
): UpdatePostInput {
  const changes: UpdatePostInput = {};
  if (input.title !== post.title) changes.title = input.title;
  if (input.content !== post.content) changes.content = input.content;
  if (input.category !== post.category) changes.category = input.category;
  return changes;
}

function saveErrorMessage({ code, message }: SerializedError) {
  // The session can run out while someone is writing. Signing in again in
  // another tab sets a new cookie, so they can save without losing the text.
  if (code === "UNAUTHORIZED") {
    return "You've been signed out. Log in again in another tab, then save. Your text is still here.";
  }
  return message ?? "Something went wrong. Please try again.";
}

// Reloading or closing the tab would throw the text away, so the browser asks
// first. Links inside the app aren't covered: Next has no way to block them.
function useWarnBeforeLeaving(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [enabled]);
}
