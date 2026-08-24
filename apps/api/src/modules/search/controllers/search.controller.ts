import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentIdentity } from '../../auth/current-identity.decorator';
import { FirebaseAuthGuard } from '../../auth/firebase-auth.guard';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { SearchQueryDto } from '../dto/search-query.dto';
import { SearchResponseDto } from '../dto/search-response.dto';
import { SearchService } from '../services/search.service';

@ApiTags('search') @ApiBearerAuth('firebase-auth') @UseGuards(FirebaseAuthGuard) @Controller({ path: 'search', version: '1' })
export class SearchController {
  constructor(private readonly service: SearchService) {}
  @Get() @ApiOperation({ summary: 'Search public content grouped by domain', description: 'Available to active guest and registered users. Results honor block and private-content visibility.' })
  @ApiOkResponse({ type: SearchResponseDto }) @ApiBadRequestResponse({ description: 'Search query, types, or limit is invalid' }) @ApiForbiddenResponse({ description: 'Application user is inactive' })
  search(@CurrentIdentity() identity: AuthenticatedIdentity, @Query() query: SearchQueryDto) { return this.service.search(identity, query); }
}
