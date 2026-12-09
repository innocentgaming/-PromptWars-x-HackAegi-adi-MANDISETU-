import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ok } from '../../lib/response.js';

const estimateTransportSchema = z.object({
  distanceKm: z.number().nonnegative(),
  quantityQuintals: z.number().positive(),
  vehicleType: z.enum(['MINI_TRUCK', 'TRACTOR_TROLLEY', 'TRUCK_10T']).default('MINI_TRUCK'),
});

const RATE_PER_KM_PER_QUINTAL = {
  MINI_TRUCK: 2.5,
  TRACTOR_TROLLEY: 2.2,
  TRUCK_10T: 1.8,
} as const;

export async function transportCostsRoutes(app: FastifyInstance): Promise<void> {
  app.post('/estimate', async (request) => {
    const input = estimateTransportSchema.parse(request.body);
    const ratePerKmPerQuintal = RATE_PER_KM_PER_QUINTAL[input.vehicleType];
    const estimatedFreight =
      Math.round(input.distanceKm * input.quantityQuintals * ratePerKmPerQuintal * 100) / 100;
    const loadingUnloadingEstimate = Math.round(input.quantityQuintals * 25 * 100) / 100;

    return ok(
      {
        vehicleType: input.vehicleType,
        distanceKm: input.distanceKm,
        quantityQuintals: input.quantityQuintals,
        ratePerKmPerQuintal,
        estimatedFreight,
        loadingUnloadingEstimate,
        totalLogisticsEstimate: estimatedFreight + loadingUnloadingEstimate,
      },
      {
        provenance: 'ESTIMATED_CALCULATION',
        disclaimer: 'Transport estimates vary by fuel price, road conditions, and seasonal demand.',
        requestId: request.id,
      },
    );
  });
}
