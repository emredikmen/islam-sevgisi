"use client";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/auth/auth-provider";
import { useRegisteredAction } from "@/auth/auth-gate";
import { ApiClientError } from "@/lib/api-client";
import { profileApi } from "@/profile/profile-api";
import type { ProfileViewModel } from "@/profile/types";
import { socialApi } from "@/social/social-api";
import type { PostViewModel } from "@/social/types";
import { AppShell } from "@/components/shell/app-shell";
import {
  Avatar,
  Button,
  Card,
  OfficialBadge,
  Skeleton,
  Tabs,
  Textarea,
  VerifiedBadge,
} from "@/components/ui";
import { PostCard } from "@/components/domain/post-card";
import { FollowListDialog } from "./follow-list-dialog";
import { ReportDialog } from "@/components/social/report-dialog";

export function ProfileView({ username }: { username: string }) {
  const auth = useAuth();
  const router = useRouter();
  const gate = useRegisteredAction(`/profile/${encodeURIComponent(username)}`);
  const [profile, setProfile] = useState<ProfileViewModel | null>(null);
  const [posts, setPosts] = useState<PostViewModel[]>([]);
  const [postCursor, setPostCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [postLoading, setPostLoading] = useState(false);
  const [error, setError] = useState<{
    status?: number;
    message: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [list, setList] = useState<"followers" | "following" | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockConfirm, setBlockConfirm] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const requestRef = useRef(0);
  const load = useCallback(async () => {
    const user = auth.firebaseUser;
    if (!user || auth.status !== "ready") return;
    const request = ++requestRef.current;
    setLoading(true);
    setError(null);
    setBlocked(false);
    try {
      const loaded = await profileApi.get(user, username);
      if (request !== requestRef.current) return;
      setProfile(loaded);
      const page = await socialApi.userPosts(user, loaded.username);
      if (request !== requestRef.current) return;
      setPosts(page.items);
      setPostCursor(page.nextCursor);
    } catch (cause) {
      if (request !== requestRef.current) return;
      setError({
        status: cause instanceof ApiClientError ? cause.status : undefined,
        message: cause instanceof Error ? cause.message : "Profil yüklenemedi.",
      });
      setProfile(null);
      setPosts([]);
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [auth.firebaseUser, auth.status, username]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active && auth.status === "ready") void load();
    });
    return () => {
      active = false;
      requestRef.current += 1;
    };
  }, [auth.status, auth.firebaseUser?.uid, load]);
  async function loadMore() {
    const user = auth.firebaseUser;
    if (!user || !profile || !postCursor || postLoading) return;
    setPostLoading(true);
    try {
      const page = await socialApi.userPosts(
        user,
        profile.username,
        postCursor,
      );
      setPosts((current) => [
        ...new Map(
          [...current, ...page.items].map((post) => [post.id, post]),
        ).values(),
      ]);
      setPostCursor(page.nextCursor);
    } catch (cause) {
      setError({
        message:
          cause instanceof Error ? cause.message : "Paylaşımlar yüklenemedi.",
      });
    } finally {
      setPostLoading(false);
    }
  }
  async function toggleFollow() {
    if (!profile || actionPending || profile.isSelf) return;
    await gate(async () => {
      const user = auth.firebaseUser;
      if (!user) return;
      const before = profile;
      const next = {
        ...profile,
        isFollowing: !profile.isFollowing,
        followerCount: Math.max(
          0,
          profile.followerCount + (profile.isFollowing ? -1 : 1),
        ),
      };
      setProfile(next);
      setActionError(null);
      setActionPending(true);
      try {
        await (before.isFollowing
          ? profileApi.unfollow(user, before.username)
          : profileApi.follow(user, before.username));
      } catch (cause) {
        setProfile(before);
        setActionError(
          cause instanceof Error
            ? cause.message
            : "Takip işlemi tamamlanamadı.",
        );
      } finally {
        setActionPending(false);
      }
    });
  }
  async function blockUser() {
    if (!profile || profile.isSelf || actionPending) return;
    await gate(async () => {
      const user = auth.firebaseUser;
      if (!user) return;
      setActionError(null);
      setActionPending(true);
      try {
        await profileApi.block(user, profile.username);
        setBlocked(true);
        setBlockConfirm(false);
        setPosts([]);
        setProfile({
          ...profile,
          isFollowing: false,
          followerCount: Math.max(
            0,
            profile.followerCount - (profile.isFollowing ? 1 : 0),
          ),
        });
      } catch (cause) {
        setActionError(
          cause instanceof Error
            ? cause.message
            : "Engelleme işlemi tamamlanamadı.",
        );
        setBlockConfirm(false);
      } finally {
        setActionPending(false);
      }
    });
  }
  async function unblockUser() {
    const user = auth.firebaseUser;
    if (!user || !profile || actionPending) return;
    setActionError(null);
    setActionPending(true);
    try {
      await profileApi.unblock(user, profile.username);
      await load();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Engel kaldırılamadı.",
      );
    } finally {
      setActionPending(false);
    }
  }
  if (auth.status === "bootstrapping")
    return (
      <ProfileShell>
        <ProfileSkeleton />
      </ProfileShell>
    );
  if (auth.status === "unauthenticated")
    return (
      <ProfileShell>
        <Card className="state">
          <h2>Profili görmek için devam edin</h2>
          <p>
            Backend profile erişimi doğrulanmış kimlik gerektiriyor; otomatik
            misafir hesabı oluşturulmadı.
          </p>
          <Link
            className="button button--primary"
            href={`/login?returnTo=${encodeURIComponent(`/profile/${username}`)}`}
          >
            Devam Et
          </Link>
        </Card>
      </ProfileShell>
    );
  if (loading)
    return (
      <ProfileShell>
        <ProfileSkeleton />
      </ProfileShell>
    );
  if (error)
    return (
      <ProfileShell>
        <Card className="state state--error">
          <h2>
            {error.status === 404
              ? "Profil bulunamadı."
              : "Profil yüklenemedi."}
          </h2>
          <p>
            {error.status === 404
              ? "Bu profil mevcut değil veya görüntülenemiyor."
              : error.message}
          </p>
          <div className="dialog-actions">
            <Link className="button button--secondary" href="/explore">
              Keşfet’e Dön
            </Link>
            {error.status !== 404 && (
              <Button onClick={() => void load()}>Tekrar Dene</Button>
            )}
          </div>
        </Card>
      </ProfileShell>
    );
  if (!profile)
    return (
      <ProfileShell>
        <ProfileSkeleton />
      </ProfileShell>
    );
  if (actionError)
    return (
      <ProfileShell>
        <Card className="state state--error">
          <h2>İşlem tamamlanamadı.</h2>
          <p role="alert">{actionError}</p>
          <Button onClick={() => setActionError(null)}>Profile Dön</Button>
        </Card>
      </ProfileShell>
    );
  return (
    <ProfileShell>
      <header className="profile-header">
        <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg" />
        <div className="profile-copy">
          <div className="profile-title">
            <h1>{profile.displayName}</h1>
            {profile.accountType === "VERIFIED" && <VerifiedBadge />}
            {profile.accountType === "OFFICIAL" && <OfficialBadge />}
          </div>
          <span>@{profile.username}</span>
          {profile.bio && <p>{profile.bio}</p>}
          <dl className="social-stats">
            <button type="button" onClick={() => setList("followers")}>
              <dt>Takipçi</dt>
              <dd>{profile.followerCount}</dd>
            </button>
            <button type="button" onClick={() => setList("following")}>
              <dt>Takip</dt>
              <dd>{profile.followingCount}</dd>
            </button>
          </dl>
        </div>
        <div className="profile-actions">
          {profile.isSelf ? (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              Profili Düzenle
            </Button>
          ) : blocked ? (
            <Button
              variant="secondary"
              disabled={actionPending}
              onClick={() => void unblockUser()}
            >
              Engeli Kaldır
            </Button>
          ) : (
            <>
              <Button
                disabled={actionPending}
                variant={profile.isFollowing ? "secondary" : "primary"}
                onClick={() => void toggleFollow()}
              >
                {profile.isFollowing ? "Takip Ediliyor" : "Takip Et"}
              </Button>
              <details className="dropdown">
                <summary aria-label="Profil menüsü">
                  <MoreHorizontal size={20} />
                </summary>
                <div className="dropdown__menu">
                  <button onClick={() => setBlockConfirm(true)}>Engelle</button>
                  <button onClick={() => setReportOpen(true)}>Bildir</button>
                </div>
              </details>
            </>
          )}
        </div>
      </header>
      {blocked ? (
        <Card className="state">
          <h2>Bu kullanıcıyı engellediniz.</h2>
          <p>
            Profil ve paylaşımlar backend görünürlük kuralları nedeniyle
            gösterilmiyor.
          </p>
        </Card>
      ) : (
        <>
          <Tabs
            selected="posts"
            items={[
              { id: "posts", label: "Paylaşımlar" },
              { id: "media", label: "Medya", disabled: true, note: "Yakında" },
            ]}
          />
          {posts.length === 0 ? (
            <Card className="state">
              <h2>Henüz paylaşım yok.</h2>
              <p>Bu profile ait görünür paylaşım bulunmuyor.</p>
            </Card>
          ) : (
            <section className="feed-list profile-feed">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onChange={(changed) =>
                    setPosts((current) =>
                      current.map((item) =>
                        item.id === changed.id ? changed : item,
                      ),
                    )
                  }
                  onUnavailable={() =>
                    setPosts((current) =>
                      current.filter((item) => item.id !== post.id),
                    )
                  }
                />
              ))}
              {postCursor && (
                <Button
                  variant="secondary"
                  disabled={postLoading}
                  onClick={() => void loadMore()}
                >
                  {postLoading ? "Yükleniyor…" : "Daha fazla göster"}
                </Button>
              )}
            </section>
          )}
        </>
      )}
      {list && (
        <FollowListDialog
          user={auth.firebaseUser!}
          username={profile.username}
          direction={list}
          onClose={() => setList(null)}
        />
      )}
      {reportOpen && (
        <ReportDialog
          targetLabel={`@${profile.username}`}
          onClose={() => setReportOpen(false)}
          onSubmit={(input) =>
            profileApi.reportUser(auth.firebaseUser!, profile.username, input)
          }
        />
      )}
      {blockConfirm && (
        <ConfirmBlock
          pending={actionPending}
          onCancel={() => setBlockConfirm(false)}
          onConfirm={() => void blockUser()}
        />
      )}
      {editOpen && (
        <EditProfile
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={(updatedUsername, displayName, bio) => {
            setEditOpen(false);
            setProfile({
              ...profile,
              username: updatedUsername,
              displayName,
              bio,
            });
            if (updatedUsername !== profile.username)
              router.replace(`/profile/${encodeURIComponent(updatedUsername)}`);
          }}
        />
      )}
    </ProfileShell>
  );
}
function ProfileShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell activePath="/profile" layout="wide">
      {children}
    </AppShell>
  );
}
function ProfileSkeleton() {
  return (
    <div className="profile-skeleton">
      <Skeleton />
      <Skeleton className="skeleton--line" />
      <Skeleton className="skeleton--line skeleton--short" />
    </div>
  );
}
function ConfirmBlock({
  pending,
  onCancel,
  onConfirm,
}: {
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="block-title"
      >
        <h2 id="block-title">Bu kullanıcıyı engellemek istiyor musunuz?</h2>
        <p>
          Karşılıklı takip ilişkileri kaldırılır ve içerikler backend
          kurallarına göre gizlenir.
        </p>
        <div className="dialog-actions">
          <Button variant="ghost" disabled={pending} onClick={onCancel}>
            Vazgeç
          </Button>
          <Button disabled={pending} onClick={onConfirm}>
            {pending ? "Engelleniyor…" : "Engelle"}
          </Button>
        </div>
      </section>
    </div>
  );
}
function EditProfile({
  profile,
  onClose,
  onSaved,
}: {
  profile: ProfileViewModel;
  onClose: () => void;
  onSaved: (username: string, displayName: string, bio: string | null) => void;
}) {
  const auth = useAuth();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await auth.completeOnboarding({
        username,
        displayName,
        bio: bio || null,
      });
      onSaved(username, displayName, bio || null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Profil güncellenemedi.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-title"
      >
        <h2 id="edit-title">Profili Düzenle</h2>
        <form onSubmit={submit}>
          <label className="field" htmlFor="edit-username">
            <span>Kullanıcı adı</span>
            <input
              id="edit-username"
              minLength={3}
              maxLength={30}
              pattern="[a-z0-9_]+"
              required
              value={username}
              onChange={(event) =>
                setUsername(event.target.value.toLowerCase())
              }
            />
          </label>
          <label className="field" htmlFor="edit-display-name">
            <span>Görünen ad</span>
            <input
              id="edit-display-name"
              minLength={1}
              maxLength={50}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
          <Textarea
            id="edit-bio"
            label="Kısa açıklama"
            maxLength={300}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={onClose}
            >
              Vazgeç
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Kaydediliyor…" : "Kaydet"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
