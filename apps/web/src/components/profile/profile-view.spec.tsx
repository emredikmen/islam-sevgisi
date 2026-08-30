import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProfileView } from "./profile-view";
import { ApiClientError } from "@/lib/api-client";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  userPosts: vi.fn(),
  follow: vi.fn(),
  unfollow: vi.fn(),
  block: vi.fn(),
  unblock: vi.fn(),
  reportUser: vi.fn(),
  replace: vi.fn(),
  auth: {
    status: "ready",
    firebaseUser: { uid: "safe" },
    isRegistered: true,
    applicationUser: {
      userType: "REGISTERED",
      status: "ACTIVE",
      profile: { username: "self" },
    },
    completeOnboarding: vi.fn(),
  },
}));
vi.mock("@/auth/auth-provider", () => ({
  useAuth: () => mocks.auth,
  useOptionalAuth: () => mocks.auth,
}));
vi.mock("@/auth/auth-gate", () => ({
  useRegisteredAction: () => async (action: () => Promise<void>) => action(),
}));
vi.mock("@/profile/profile-api", () => ({
  profileApi: {
    get: mocks.get,
    followers: vi.fn(),
    following: vi.fn(),
    follow: mocks.follow,
    unfollow: mocks.unfollow,
    block: mocks.block,
    unblock: mocks.unblock,
    reportUser: mocks.reportUser,
  },
}));
vi.mock("@/social/social-api", () => ({
  socialApi: { userPosts: mocks.userPosts },
}));
vi.mock("@/components/domain/post-card", () => ({
  PostCard: ({ post }: { post: { content: string } }) => (
    <article>{post.content}</article>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const profile = {
  username: "target",
  displayName: "Target",
  bio: "Bio",
  avatarUrl: null,
  coverUrl: null,
  accountType: "VERIFIED",
  isPrivate: false,
  followerCount: 4,
  followingCount: 2,
  isSelf: false,
  isFollowing: false,
};
const post = {
  id: "p1",
  content: "Gerçek paylaşım",
  author: {
    username: "target",
    displayName: "Target",
    avatarUrl: null,
    accountType: "VERIFIED",
  },
  media: [],
  likeCount: 0,
  isLiked: false,
  isBookmarked: false,
  createdAt: "2026-08-01T00:00:00Z",
};

describe("ProfileView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.auth, {
      status: "ready",
      firebaseUser: { uid: "safe" },
      isRegistered: true,
      applicationUser: {
        userType: "REGISTERED",
        status: "ACTIVE",
        profile: { username: "self" },
      },
    });
    mocks.get.mockResolvedValue(profile);
    mocks.userPosts.mockResolvedValue({ items: [post], nextCursor: null });
    mocks.follow.mockResolvedValue(undefined);
    mocks.unfollow.mockResolvedValue(undefined);
    mocks.block.mockResolvedValue(undefined);
  });
  it("renders the real public profile, badge, counts and shared post projection", async () => {
    render(<ProfileView username="target" />);
    expect(
      await screen.findByRole("heading", { name: "Target" }),
    ).toBeVisible();
    expect(screen.getByText("@target")).toBeVisible();
    expect(screen.getByText("Gerçek paylaşım")).toBeVisible();
    expect(screen.getByText("4")).toBeVisible();
    expect(screen.queryByText(/admin|moderator/i)).not.toBeInTheDocument();
  });
  it("optimistically follows and rolls back a failed mutation", async () => {
    mocks.follow.mockRejectedValue(new Error("Takip başarısız"));
    render(<ProfileView username="target" />);
    const button = await screen.findByRole("button", { name: "Takip Et" });
    fireEvent.click(button);
    expect(screen.getByText("5")).toBeVisible();
    await waitFor(() => expect(mocks.follow).toHaveBeenCalledOnce());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Takip başarısız",
    );
    fireEvent.click(screen.getByRole("button", { name: "Profile Dön" }));
    expect(screen.getByText("4")).toBeVisible();
  });
  it("requires confirmation before blocking", async () => {
    render(<ProfileView username="target" />);
    await screen.findByRole("heading", { name: "Target" });
    fireEvent.click(screen.getByLabelText("Profil menüsü"));
    fireEvent.click(screen.getByRole("button", { name: "Engelle" }));
    expect(mocks.block).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("alertdialog").querySelector("button:last-child")!,
    );
    await waitFor(() => expect(mocks.block).toHaveBeenCalledOnce());
    expect(screen.getByText(/engellediniz/)).toBeVisible();
  });
  it("does not offer follow or block on the own profile", async () => {
    mocks.get.mockResolvedValue({ ...profile, username: "self", isSelf: true });
    render(<ProfileView username="self" />);
    expect(
      await screen.findByRole("button", { name: "Profili Düzenle" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Takip Et" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Profil menüsü")).not.toBeInTheDocument();
  });

  it("renders a neutral 404 without a retry action", async () => {
    mocks.get.mockRejectedValue(new ApiClientError(404, "hidden"));
    render(<ProfileView username="missing" />);
    expect(await screen.findByRole("heading", { name: "Profil bulunamadı." })).toBeVisible();
    expect(screen.getByText(/mevcut değil veya görüntülenemiyor/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Tekrar Dene" })).not.toBeInTheDocument();
  });

  it("retries a safe profile loading error", async () => {
    mocks.get.mockRejectedValueOnce(new Error("Geçici hata")).mockResolvedValueOnce(profile);
    render(<ProfileView username="target" />);
    expect(await screen.findByText("Geçici hata")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Tekrar Dene" }));
    expect(await screen.findByRole("heading", { name: "Target" })).toBeVisible();
  });

  it("shows empty posts and paginates with deduplication", async () => {
    mocks.userPosts.mockResolvedValueOnce({ items: [], nextCursor: null });
    const first = render(<ProfileView username="target" />);
    expect(await screen.findByText("Henüz paylaşım yok.")).toBeVisible();
    first.unmount();
    mocks.userPosts.mockReset().mockResolvedValueOnce({ items: [post], nextCursor: "opaque" }).mockResolvedValueOnce({ items: [post, { ...post, id: "p2", content: "İkinci" }], nextCursor: null });
    render(<ProfileView username="target" />);
    fireEvent.click(await screen.findByRole("button", { name: "Daha fazla göster" }));
    await waitFor(() => expect(mocks.userPosts).toHaveBeenLastCalledWith(mocks.auth.firebaseUser, "target", "opaque"));
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("unfollows once and never makes the count negative", async () => {
    mocks.get.mockResolvedValue({ ...profile, isFollowing: true, followerCount: 0 });
    render(<ProfileView username="target" />);
    const button = await screen.findByRole("button", { name: "Takip Ediliyor" });
    fireEvent.click(button); fireEvent.click(button);
    await waitFor(() => expect(mocks.unfollow).toHaveBeenCalledOnce());
    expect(screen.getByText("0")).toBeVisible();
  });

  it("keeps content after a failed block request", async () => {
    mocks.block.mockRejectedValue(new Error("Engelleme başarısız"));
    render(<ProfileView username="target" />);
    await screen.findByRole("heading", { name: "Target" });
    fireEvent.click(screen.getByLabelText("Profil menüsü")); fireEvent.click(screen.getByRole("button", { name: "Engelle" }));
    fireEvent.click(screen.getByRole("alertdialog").querySelector("button:last-child")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Engelleme başarısız");
    fireEvent.click(screen.getByRole("button", { name: "Profile Dön" }));
    expect(screen.getByText("Gerçek paylaşım")).toBeVisible();
  });
});
