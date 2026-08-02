import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GATEWAY_URL } from '../config/api.config';
import { CreateOrderRequest, CreateOrderResponse } from '../models/payment.model';

const BASE = `${GATEWAY_URL}/api/v1/payments`;

@Injectable({ providedIn: 'root' })
export class PaymentApiService {
  private readonly http = inject(HttpClient);

  createOrder(request: CreateOrderRequest): Observable<CreateOrderResponse> {
    return this.http.post<CreateOrderResponse>(`${BASE}/order`, request);
  }
}
