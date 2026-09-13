import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DhikrSearchRow, HadithSearchRow, MediaSearchRow, PostSearchRow, QuranSearchRow, UserSearchRow } from '../search.types';

@Injectable()
export class SearchRepository {
  constructor(private readonly dataSource: DataSource) {}

  searchUsers(userId: string, query: string, limit: number): Promise<UserSearchRow[]> {
    const pattern = this.pattern(query);
    return this.dataSource.query<UserSearchRow[]>(`
      SELECT p.username, p.display_name AS "displayName", p.avatar_url AS "avatarUrl", p.account_type AS "accountType"
      FROM profiles p JOIN users u ON u.id=p.user_id
      WHERE u.status='ACTIVE' AND u.deleted_at IS NULL
        AND (lower(p.username) LIKE lower($2) ESCAPE '\\' OR lower(p.display_name) LIKE lower($2) ESCAPE '\\')
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE
          (b.blocker_user_id=$1 AND b.blocked_user_id=u.id) OR (b.blocker_user_id=u.id AND b.blocked_user_id=$1))
      ORDER BY CASE WHEN lower(p.username)=lower($3) THEN 0 WHEN lower(p.username) LIKE lower($4) ESCAPE '\\' THEN 1
        WHEN lower(p.display_name) LIKE lower($4) ESCAPE '\\' THEN 2 ELSE 3 END,
        greatest(similarity(lower(p.username),lower($3)),similarity(lower(p.display_name),lower($3))) DESC,
        lower(p.username) ASC, p.user_id ASC LIMIT $5`, [userId, pattern, query, this.prefix(query), limit]);
  }

  searchPosts(userId: string, query: string, includePersonalState: boolean, limit: number): Promise<PostSearchRow[]> {
    return this.dataSource.query<PostSearchRow[]>(`
      SELECT p.id,p.content,p.created_at AS "createdAt",pr.username,pr.display_name AS "displayName",pr.avatar_url AS "avatarUrl",pr.account_type AS "accountType",
        (SELECT count(*) FROM post_likes pl WHERE pl.post_id=p.id)::text AS "likeCount",
        (SELECT count(*) FROM post_comments pc JOIN users ca ON ca.id=pc.author_user_id WHERE pc.post_id=p.id AND pc.status='ACTIVE' AND pc.deleted_at IS NULL AND ca.status='ACTIVE' AND ca.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM user_blocks cb WHERE (cb.blocker_user_id=$1 AND cb.blocked_user_id=pc.author_user_id) OR (cb.blocker_user_id=pc.author_user_id AND cb.blocked_user_id=$1)))::text AS "commentCount",
        ${includePersonalState ? 'EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id=p.id AND pl.user_id=$1)' : 'false'} AS "isLiked",
        ${includePersonalState ? 'EXISTS(SELECT 1 FROM post_bookmarks pb WHERE pb.post_id=p.id AND pb.user_id=$1)' : 'false'} AS "isBookmarked"
      FROM posts p JOIN users u ON u.id=p.author_user_id JOIN profiles pr ON pr.user_id=u.id
      WHERE p.status='ACTIVE' AND p.deleted_at IS NULL AND p.content IS NOT NULL
        AND u.status='ACTIVE' AND u.deleted_at IS NULL AND lower(p.content) LIKE lower($2) ESCAPE '\\'
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE
          (b.blocker_user_id=$1 AND b.blocked_user_id=u.id) OR (b.blocker_user_id=u.id AND b.blocked_user_id=$1))
      ORDER BY similarity(lower(p.content),lower($3)) DESC,p.created_at DESC,p.id DESC LIMIT $4`,
      [userId, this.pattern(query), query, limit]);
  }

  searchMedia(postIds: string[]): Promise<MediaSearchRow[]> {
    if (postIds.length === 0) return Promise.resolve([]);
    return this.dataSource.query<MediaSearchRow[]>(`SELECT id,post_id AS "postId",media_type AS "mediaType",storage_key AS "storageKey",mime_type AS "mimeType",width,height,duration_ms AS "durationMs",sort_order AS "sortOrder" FROM post_media WHERE post_id=ANY($1::uuid[]) ORDER BY post_id,sort_order`, [postIds]);
  }

  searchQuran(query: string, limit: number): Promise<QuranSearchRow[]> {
    const pattern = this.pattern(query);
    return this.dataSource.query<QuranSearchRow[]>(`
      WITH default_source AS (SELECT id FROM quran_translation_sources WHERE is_active=true AND is_default=true AND language_code='tr' ORDER BY id LIMIT 1), results AS (
        SELECT 'SURAH'::text kind,s.surah_number "surahNumber",s.name_arabic "nameArabic",s.name_latin "nameLatin",s.name_turkish "nameTurkish",s.ayah_count "ayahCount",NULL::smallint "ayahNumber",NULL::text "arabicText",NULL::text translation,
          CASE WHEN lower(s.name_arabic)=lower($2) OR lower(s.name_latin)=lower($2) OR lower(coalesce(s.name_turkish,''))=lower($2) THEN 0 WHEN lower(s.name_arabic) LIKE lower($3) ESCAPE '\\' OR lower(s.name_latin) LIKE lower($3) ESCAPE '\\' OR lower(coalesce(s.name_turkish,'')) LIKE lower($3) ESCAPE '\\' THEN 1 ELSE 2 END rank,
          greatest(similarity(lower(s.name_arabic),lower($2)),similarity(lower(s.name_latin),lower($2)),similarity(lower(coalesce(s.name_turkish,'')),lower($2))) score,0 kind_rank
        FROM quran_surahs s WHERE lower(s.name_arabic||' '||s.name_latin||' '||coalesce(s.name_turkish,'')) LIKE lower($1) ESCAPE '\\'
        UNION ALL
        SELECT 'AYAH',s.surah_number,NULL,NULL,NULL,NULL,a.ayah_number,a.arabic_text,t.text,3,similarity(lower(a.arabic_text),lower($2)),1
        FROM quran_ayahs a JOIN quran_surahs s ON s.id=a.surah_id LEFT JOIN default_source ds ON true LEFT JOIN quran_translations t ON t.ayah_id=a.id AND t.translation_source_id=ds.id
        WHERE a.arabic_text LIKE $1 ESCAPE '\\' OR t.text ILIKE $1 ESCAPE '\\')
      SELECT kind,"surahNumber","nameArabic","nameLatin","nameTurkish","ayahCount","ayahNumber","arabicText",translation FROM results
      ORDER BY kind_rank,rank,score DESC,"surahNumber","ayahNumber" NULLS FIRST LIMIT $4`, [pattern, query, this.prefix(query), limit]);
  }

  searchDhikr(query: string, limit: number): Promise<DhikrSearchRow[]> {
    return this.dataSource.query<DhikrSearchRow[]>(`SELECT id,code,kind,title,arabic_text AS "arabicText",transliteration,meaning_tr AS meaning FROM dhikrs WHERE kind='PREDEFINED' AND status='ACTIVE' AND deleted_at IS NULL AND lower(title||' '||coalesce(arabic_text,'')||' '||coalesce(transliteration,'')) LIKE lower($1) ESCAPE '\\' ORDER BY CASE WHEN lower(title)=lower($2) THEN 0 WHEN lower(title) LIKE lower($3) ESCAPE '\\' THEN 1 ELSE 2 END,similarity(lower(title||' '||coalesce(transliteration,'')),lower($2)) DESC,code,id LIMIT $4`, [this.pattern(query), query, this.prefix(query), limit]);
  }

  searchHadith(query: string, limit: number): Promise<HadithSearchRow[]> {
    return this.dataSource.query<HadithSearchRow[]>(`SELECT c.code AS "collectionCode",c.name AS "collectionName",b.code AS "bookCode",b.title AS "bookTitle",h.reference_key AS "referenceKey",h.display_reference AS "displayReference" FROM hadiths h JOIN hadith_collections c ON c.id=h.collection_id LEFT JOIN hadith_books b ON b.id=h.book_id WHERE h.status='ACTIVE' AND c.status='ACTIVE' AND lower(c.name||' '||coalesce(b.title,'')||' '||h.reference_key||' '||h.display_reference) LIKE lower($1) ESCAPE '\\' ORDER BY CASE WHEN lower(h.reference_key)=lower($2) THEN 0 ELSE 1 END,similarity(lower(c.name||' '||coalesce(b.title,'')||' '||h.reference_key||' '||h.display_reference),lower($2)) DESC,h.collection_sequence,h.id LIMIT $3`, [this.pattern(query), query, limit]);
  }

  private pattern(value: string): string { return `%${this.escape(value)}%`; }
  private prefix(value: string): string { return `${this.escape(value)}%`; }
  private escape(value: string): string { return value.replace(/[\\%_]/gu, '\\$&'); }
}
