"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { profileApi } from "@/profile/profile-api";
import type { FollowListItemViewModel } from "@/profile/types";
import { Avatar, Button, OfficialBadge, VerifiedBadge } from "@/components/ui";
import { useDialogFocus } from "@/components/ui/dialog";

export function FollowListDialog({
  user,
  username,
  direction,
  onClose,
}: {
  user: User;
  username: string;
  direction: "followers" | "following";
  onClose: () => void;
}) {
  const dialogRef = useDialogFocus(onClose);
  const [items, setItems] = useState<FollowListItemViewModel[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(
    async (next?: string) => {
      setLoading(true);
      setError(null);
      try {
        const page = await profileApi[direction](user, username, next);
        setItems((current) =>
          next
            ? [
                ...new Map(
                  [...current, ...page.items].map((item) => [
                    item.username,
                    item,
                  ]),
                ).values(),
              ]
            : page.items,
        );
        setCursor(page.nextCursor);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Liste yüklenemedi.");
      } finally {
        setLoading(false);
      }
    },
    [direction, user, username],
  );
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        ref={dialogRef}
        className="auth-modal follow-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="follow-list-title"
      >
        <header>
          <h2 id="follow-list-title">
            {direction === "followers" ? "Takipçiler" : "Takip Edilenler"}
          </h2>
          <Button variant="ghost" onClick={onClose}>
            Kapat
          </Button>
        </header>
        {loading && items.length === 0 ? (
          <p>Yükleniyor…</p>
        ) : error ? (
          <>
            <p className="auth-error" role="alert">
              {error}
            </p>
            <Button onClick={() => void load()}>Tekrar Dene</Button>
          </>
        ) : items.length === 0 ? (
          <p>Henüz kimse yok.</p>
        ) : (
          <div className="follow-list">
            {items.map((item) => (
              <Link
                href={`/profile/${encodeURIComponent(item.username)}`}
                key={item.username}
                onClick={onClose}
              >
                <Avatar name={item.displayName} src={item.avatarUrl} size="sm" />
                <span>
                  <strong>{item.displayName}</strong>
                  <small>@{item.username}</small>
                </span>
                {item.accountType === "VERIFIED" && <VerifiedBadge />}
                {item.accountType === "OFFICIAL" && <OfficialBadge />}
              </Link>
            ))}
          </div>
        )}
        {cursor && (
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => void load(cursor)}
          >
            {loading ? "Yükleniyor…" : "Daha fazla göster"}
          </Button>
        )}
      </section>
    </div>
  );
}
