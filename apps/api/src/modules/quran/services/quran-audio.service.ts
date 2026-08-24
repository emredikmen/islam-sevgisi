import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { QuranAudioQueryDto } from '../dto/quran-audio.dto';
import { QuranReciter, QuranSurahAudioTrack } from '../entities/quran-audio.entities';
import { QuranAudioRepository } from '../repositories/quran-audio.repository';
import { QuranRepository } from '../repositories/quran.repository';
import { QuranAudioUrlResolver } from './quran-audio-url.resolver';

@Injectable()
export class QuranAudioService {
  constructor(private readonly audio: QuranAudioRepository, private readonly quran: QuranRepository, private readonly users: UserService, private readonly urls: QuranAudioUrlResolver) {}
  async reciters(identity: AuthenticatedIdentity) { await this.activeUser(identity); return { items: (await this.audio.listReciters()).map((reciter) => this.reciter(reciter)) }; }
  async tracks(identity: AuthenticatedIdentity, surahNumber: number, query: QuranAudioQueryDto) {
    await this.activeUser(identity); const surah = await this.quran.findSurah(surahNumber); if (!surah) throw new NotFoundException('Surah not found');
    const reciter = query.reciter ? await this.audio.findReciter(query.reciter) : null; if (query.reciter && !reciter) throw new NotFoundException('Reciter not found');
    return { surahNumber, items: (await this.audio.listTracks(surah.id, reciter?.id)).map((track) => this.track(track)) };
  }
  private activeUser(identity: AuthenticatedIdentity) { return this.users.requireActiveByFirebaseUid(identity.firebaseUid); }
  private reciter(reciter: QuranReciter) { return { code: reciter.code, displayName: reciter.displayName, nameArabic: reciter.nameArabic, countryCode: reciter.countryCode }; }
  private track(track: QuranSurahAudioTrack) { return { reciter: this.reciter(track.reciter), mimeType: track.mimeType, durationMs: track.durationMs, playbackUrl: this.urls.resolve(track), source: { code: track.source.code, name: track.source.name, provider: track.source.provider, sourceUrl: track.source.sourceUrl, licenseName: track.source.licenseName, licenseUrl: track.source.licenseUrl, version: track.source.version, attributionText: track.source.attributionText } }; }
}
