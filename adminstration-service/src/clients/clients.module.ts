import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccountsClient } from './accounts.client';
import { DealsClient } from './deals.client';
import { FakeAccountsClient } from './fake-accounts.client';
import { FakeDealsClient } from './fake-deals.client';
import { FakeListingsClient } from './fake-listings.client';
import { FakeNotificationsClient } from './fake-notifications.client';
import { FakeOffersClient } from './fake-offers.client';
import { ListingsClient } from './listings.client';
import { NotificationsClient } from './notifications.client';
import { OffersClient } from './offers.client';
import { RealAccountsClient } from './real-accounts.client';
import { RealDealsClient } from './real-deals.client';
import { RealListingsClient } from './real-listings.client';
import { RealNotificationsClient } from './real-notifications.client';
import { RealOffersClient } from './real-offers.client';

// Chooses the fake or the real version of each service, using the flags in .env.
// A flag set to the text "false" means use the real service. Anything else means fake.
@Module({
  providers: [
    {
      provide: AccountsClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AccountsClient => {
        if (config.get<string>('FAKE_ACCOUNTS') === 'false') {
          const url = config.get<string>('ACCOUNT_SERVICE_URL');
          return new RealAccountsClient(String(url));
        }
        return new FakeAccountsClient();
      },
    },
    {
      provide: ListingsClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService): ListingsClient => {
        if (config.get<string>('FAKE_LISTINGS') === 'false') {
          const url = config.get<string>('LISTING_SERVICE_URL');
          return new RealListingsClient(String(url));
        }
        return new FakeListingsClient();
      },
    },
    {
      provide: NotificationsClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService): NotificationsClient => {
        if (config.get<string>('FAKE_NOTIFICATIONS') === 'false') {
          const url = config.get<string>('NOTIFICATION_SERVICE_URL');
          return new RealNotificationsClient(String(url));
        }
        return new FakeNotificationsClient();
      },
    },
    {
      provide: OffersClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService): OffersClient => {
        if (config.get<string>('FAKE_OFFERS') === 'false') {
          const url = config.get<string>('OFFERS_SERVICE_URL');
          return new RealOffersClient(String(url));
        }
        return new FakeOffersClient();
      },
    },
    {
      provide: DealsClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService): DealsClient => {
        if (config.get<string>('FAKE_DEALS') === 'false') {
          const url = config.get<string>('DEAL_SERVICE_URL');
          return new RealDealsClient(String(url));
        }
        return new FakeDealsClient();
      },
    },
  ],
  exports: [AccountsClient, DealsClient, ListingsClient, NotificationsClient, OffersClient],
})
export class ClientsModule {}
