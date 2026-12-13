import { screen, waitFor } from "@testing-library/react";
import { Activity } from "react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import { apiError, makePost, mockFetch } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { PostForm } from "./post-form";
import { selectFeed } from "./posts-slice";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const existing = makePost(1);
const title = () => screen.getByLabelText("Title");
const content = () => screen.getByLabelText("Content");
const category = (name: string) => screen.getByRole("radio", { name });

describe("writing a new post", () => {
  it("shows what's missing without calling the API", async () => {
    const fetchMock = mockFetch();
    const { user } = renderWithStore(<PostForm />);

    await user.type(title(), "   ");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(title()).toHaveAccessibleDescription("Title is required");
    expect(content()).toHaveAccessibleDescription(/^Content is required/);
    expect(
      screen.getByRole("group", { name: "Category" }),
    ).toHaveAccessibleDescription("Choose a category");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("publishes the post and opens it", async () => {
    const fetchMock = mockFetch(
      Response.json({ post: existing }, { status: 201 }),
    );
    const { user, store } = renderWithStore(<PostForm />);

    await user.type(title(), "  Post 1 ");
    await user.click(category("Books"));
    await user.type(content(), "Content of post 1");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          title: "Post 1",
          content: "Content of post 1",
          category: "books",
        }),
      }),
    );
    expect(router.replace).toHaveBeenCalledWith(`/posts/${existing.slug}`);
    expect(selectFeed(store.getState(), "all")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Publishing" })).toBeDisabled();
  });

  it("tells a writer who was signed out how to save without losing the text", async () => {
    mockFetch(apiError(401, "UNAUTHORIZED", "You need to sign in to do that"));
    const { user } = renderWithStore(<PostForm />);

    await user.type(title(), "Draft");
    await user.click(category("Life"));
    await user.type(content(), "Some text");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Log in again in another tab",
    );
    expect(content()).toHaveValue("Some text");
    expect(screen.getByRole("button", { name: "Publish" })).toBeEnabled();
  });

  it("asks before the tab is closed with unsaved text", async () => {
    const { user } = renderWithStore(<PostForm />);
    const closeTab = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(closeTab()).toBe(false);
    await user.type(title(), "Draft");
    expect(closeTab()).toBe(true);
  });

  it("is headed New post and cancels back to the home page", () => {
    renderWithStore(<PostForm />);

    expect(
      screen.getByRole("heading", { name: "New post" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("editing a post", () => {
  it("starts from the post and sends only what changed", async () => {
    const fetchMock = mockFetch(
      Response.json({ post: { ...existing, title: "Better title" } }),
    );
    const { user } = renderWithStore(<PostForm post={existing} />);

    expect(
      screen.getByRole("heading", { name: "Edit post" }),
    ).toBeInTheDocument();

    expect(content()).toHaveValue(existing.content);
    expect(category("Tech")).toBeChecked();
    await user.clear(title());
    await user.type(title(), "Better title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(`/posts/${existing.slug}`),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/posts/${existing.id}`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ title: "Better title" }),
      }),
    );
  });

  it("moves the post to another category", async () => {
    const fetchMock = mockFetch(
      Response.json({ post: { ...existing, category: "travel" } }),
    );
    const { user } = renderWithStore(<PostForm post={existing} />);

    await user.click(category("Travel"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/posts/${existing.id}`,
      expect.objectContaining({
        body: JSON.stringify({ category: "travel" }),
      }),
    );
  });

  it("goes back to the post without a request when nothing changed", async () => {
    const fetchMock = mockFetch();
    const { user } = renderWithStore(<PostForm post={existing} />);

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith(`/posts/${existing.slug}`);
  });

  it("shows why saving failed and lets the user try again", async () => {
    mockFetch(apiError(404, "NOT_FOUND", "Post not found"));
    const { user } = renderWithStore(<PostForm post={existing} />);

    await user.type(content(), " More.");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Post not found");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("cancels back to the post", () => {
    renderWithStore(<PostForm post={existing} />);

    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      `/posts/${existing.slug}`,
    );
  });
});

// Next keeps pages the user left mounted but hidden, using React's Activity.
describe("coming back to the form", () => {
  function renderHideable() {
    const view = renderWithStore(
      <Activity mode="visible">
        <PostForm />
      </Activity>,
    );
    const leaveAndComeBack = () => {
      for (const mode of ["hidden", "visible"] as const) {
        view.rerender(
          <Provider store={view.store}>
            <Activity mode={mode}>
              <PostForm />
            </Activity>
          </Provider>,
        );
      }
    };
    return { ...view, leaveAndComeBack };
  }

  it("keeps a draft that wasn't saved", async () => {
    const { user, leaveAndComeBack } = renderHideable();

    await user.type(title(), "Draft");
    leaveAndComeBack();

    expect(title()).toHaveValue("Draft");
  });

  it("is empty again after the post was published", async () => {
    mockFetch(Response.json({ post: existing }, { status: 201 }));
    const { user, leaveAndComeBack } = renderHideable();

    await user.type(title(), "Post 1");
    await user.click(category("Travel"));
    await user.type(content(), "Content of post 1");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    leaveAndComeBack();

    expect(title()).toHaveValue("");
    expect(category("Travel")).not.toBeChecked();
    expect(content()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Publish" })).toBeEnabled();
  });
});
