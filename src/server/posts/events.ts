export type PostChange =
  | { type: "created" | "updated" | "deleted"; slug: string }
  | { type: "liked" | "unliked"; postId: string }
  | { type: "commented" | "comment-deleted"; postId: string };

type Listener = (change: PostChange) => void;

const listeners = new Set<Listener>();

/** Runs `listener` after every post change. Returns a function that stops it. */
export function onPostChange(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Called after the change is saved. A listener that fails is logged and
// skipped: the post is already in the database, so the request still succeeds.
export function notifyPostChange(change: PostChange) {
  for (const listener of listeners) {
    try {
      listener(change);
    } catch (error) {
      console.error("Post change listener failed", error);
    }
  }
}
