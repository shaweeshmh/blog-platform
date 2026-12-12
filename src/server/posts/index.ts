import "server-only";
import { invalidatePostCache } from "./cache";
import { onPostChange } from "./events";

// Observer: the service announces post changes and the cache reacts to them.
// The service never imports anything from Next.js, so its tests run without
// it, and other reactions (a search index, notifications) can subscribe later
// without touching the service.
onPostChange(invalidatePostCache);

export {
  getLatestPosts,
  getPostComments,
  getPublishedPost,
  waitForRequestIfSelfHosted,
} from "./cache";
export { createComment, deleteComment, listComments } from "./comments";
export { getLikes, likePost, unlikePost } from "./likes";
export {
  createPost,
  deletePost,
  findPostBySlug,
  getPost,
  listPosts,
  updatePost,
} from "./service";
