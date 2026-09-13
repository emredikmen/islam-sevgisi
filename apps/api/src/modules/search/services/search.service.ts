import { Inject, Injectable } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { OBJECT_STORAGE, ObjectStoragePort } from '../../storage/object-storage.port';
import { SearchQueryDto } from '../dto/search-query.dto';
import { SearchResponseDto, SearchSectionDto, SearchSectionsDto } from '../dto/search-response.dto';
import { MediaSearchRow, SearchType } from '../search.types';
import { SearchRepository } from '../repositories/search.repository';

@Injectable()
export class SearchService {
  constructor(private readonly repository: SearchRepository, private readonly users: UserService, @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort) {}

  async search(identity: AuthenticatedIdentity, input: SearchQueryDto): Promise<SearchResponseDto> {
    const user = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    const limit = input.limitPerType;
    const jobs = input.types.map(async (type) => [type, await this.section(type, user.id, user.userType === UserType.REGISTERED, input.q, limit)] as const);
    const sections: SearchSectionsDto = {};
    for (const [type, section] of await Promise.all(jobs)) sections[type.toLowerCase() as keyof SearchSectionsDto] = section as never;
    return { query: input.q, requestedTypes: input.types, sections };
  }

  private async section(type: SearchType, userId: string, personal: boolean, query: string, limit: number): Promise<SearchSectionDto<unknown>> {
    if (type === SearchType.USERS) return this.page(await this.repository.searchUsers(userId, query, limit + 1), limit);
    if (type === SearchType.POSTS) {
      const rows = await this.repository.searchPosts(userId, query, personal, limit + 1);
      const page = rows.slice(0, limit);
      const media = await this.repository.searchMedia(page.map((row) => row.id));
      const byPost = new Map<string, MediaSearchRow[]>();
      for (const item of media) byPost.set(item.postId, [...(byPost.get(item.postId) ?? []), item]);
      return { items: page.map((row) => ({ id: row.id, content: row.content, author: { username: row.username, displayName: row.displayName, avatarUrl: row.avatarUrl, accountType: row.accountType }, media: (byPost.get(row.id) ?? []).map((item) => ({ id: item.id, mediaType: item.mediaType, url: this.storage.getPublicUrl(item.storageKey), mimeType: item.mimeType, width: item.width, height: item.height, durationMs: item.durationMs, sortOrder: item.sortOrder })), likeCount: Number(row.likeCount), commentCount: Number(row.commentCount ?? 0), isLiked: personal && Boolean(row.isLiked), isBookmarked: personal && Boolean(row.isBookmarked), createdAt: new Date(row.createdAt).toISOString() })), hasMore: rows.length > limit };
    }
    if (type === SearchType.QURAN) return this.page(await this.repository.searchQuran(query, limit + 1), limit);
    if (type === SearchType.DHIKR) return this.page(await this.repository.searchDhikr(query, limit + 1), limit);
    const rows = await this.repository.searchHadith(query, limit + 1);
    return this.page(rows.map((row) => ({ collection: { code: row.collectionCode, name: row.collectionName }, book: row.bookCode && row.bookTitle ? { code: row.bookCode, title: row.bookTitle } : null, referenceKey: row.referenceKey, reference: row.displayReference })), limit);
  }

  private page<T>(rows: T[], limit: number): SearchSectionDto<T> { return { items: rows.slice(0, limit), hasMore: rows.length > limit }; }
}
