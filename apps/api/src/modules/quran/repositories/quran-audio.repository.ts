import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuranReciter, QuranSurahAudioTrack } from '../entities/quran-audio.entities';

@Injectable()
export class QuranAudioRepository {
  constructor(@InjectRepository(QuranReciter) private readonly reciters: Repository<QuranReciter>, @InjectRepository(QuranSurahAudioTrack) private readonly tracks: Repository<QuranSurahAudioTrack>) {}
  listReciters() { return this.reciters.find({ where: { status: 'ACTIVE' }, order: { displayName: 'ASC', code: 'ASC' } }); }
  findReciter(code: string) { return this.reciters.findOneBy({ code, status: 'ACTIVE' }); }
  listTracks(surahId: number, reciterId?: string) {
    const query = this.tracks.createQueryBuilder('track').innerJoinAndSelect('track.reciter', 'reciter', 'reciter.status = :active', { active: 'ACTIVE' }).innerJoinAndSelect('track.source', 'source', 'source.is_active = TRUE').where('track.surah_id = :surahId', { surahId }).andWhere('track.status = :active', { active: 'ACTIVE' });
    if (reciterId) query.andWhere('track.reciter_id = :reciterId', { reciterId });
    return query.orderBy('reciter.display_name', 'ASC').addOrderBy('reciter.code', 'ASC').addOrderBy('source.code', 'ASC').getMany();
  }
}
