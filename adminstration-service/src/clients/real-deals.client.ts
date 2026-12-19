import { BadGatewayException } from '@nestjs/common';
import { DealsClient } from './deals.client';
import { Deal } from './deal.types';
import { callService, fixId, listFrom } from './service-call';

// The real Deal service. Used when FAKE_DEALS=false.
//
// The Deal service must offer this call to a token with role = admin:
//   GET /deals/all   (every deal of every member, any status)
export class RealDealsClient extends DealsClient {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async getAllDeals(token: string): Promise<Deal[]> {
    const result = await callService('Deal', this.baseUrl, '/deals/all', token);

    if (result.status >= 400) {
      throw new BadGatewayException('The Deal service could not give the deals.');
    }

    const deals: Deal[] = [];
    for (const item of listFrom(result.data)) {
      deals.push(fixId(item) as Deal);
    }
    return deals;
  }
}
