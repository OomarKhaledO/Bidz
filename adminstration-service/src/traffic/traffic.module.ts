import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TrafficIngestController } from './traffic-ingest.controller';
import { TrafficController } from './traffic.controller';
import { TrafficMiddleware } from './traffic.middleware';
import { TrafficService } from './traffic.service';

@Module({
  imports: [AuthModule],
  controllers: [TrafficController, TrafficIngestController],
  providers: [TrafficService],
  exports: [TrafficService],
})
export class TrafficModule implements NestModule {
  // The middleware watches every route of the service.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TrafficMiddleware).forRoutes('*');
  }
}
