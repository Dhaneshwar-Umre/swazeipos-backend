
import { Injectable } from '@nestjs/common';

export enum PaymentStatus {
    SUCCESS = 'SUCCESS',
    FAILED = 'FAILED',
}

@Injectable()
export class PaymentService {

    async processPayment(
        amount: number,
        paymentMethod: string,
        idempotencyKey: string,
    ) {
        // Mock payment response
        const isSuccess = paymentMethod !== 'FAIL';

        return {
            status: isSuccess
                ? PaymentStatus.SUCCESS
                : PaymentStatus.FAILED,

            transactionId: `TXN-${idempotencyKey}`,
            amount,
            paymentMethod,
        };
    }
}
