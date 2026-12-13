import api from '../auth/authService';

export interface SubscribePayload {
    planId: string;
    billingCycle: 'mensal' | 'anual';
    billingType: 'PIX' | 'BOLETO' | 'CREDIT_CARD';
    name: string;
    email: string;
    cpf: string;
    phone?: string;
    installments?: number;
    creditCard?: {
        holderName: string;
        number: string;
        expiryMonth: string;
        expiryYear: string;
        ccv: string;
    };
    creditCardHolderInfo?: {
        name: string;
        email: string;
        cpfCnpj: string;
        postalCode: string;
        addressNumber: string;
        phone: string;
    };
}

export interface SubscribeResponse {
    message: string;
    subscriptionId?: string;
    paymentId?: string;
    billingType: string;
    status: string;
    isPaid?: boolean;
    token?: string;
    user?: any;
    pixQrCode?: {
        encodedImage: string;
        payload: string;
        expirationDate?: string;
    } | null;
    bankSlipUrl?: string | null;
    invoiceUrl?: string | null;
}

export interface PaymentStatusResponse {
    id: string;
    status: string;
    isPaid: boolean;
    paymentDate?: string | null;
    pixQrCodeUrl?: string | null;
    pixCopyPaste?: string | null;
}

export interface SubscriptionInvoiceItem {
    id: string;
    value?: number;
    amount?: number;
    status: string;
    billingType?: string;
    dueDate?: string | null;
    paymentDate?: string | null;
    invoiceUrl?: string | null;
    createdAt?: string;
}

export interface SubscriptionStatusResponse {
    subscriptionStatus: string;
    subscriptionDueDate?: string | null;
    billingCycle?: string | null;
    asaasSubscriptionId?: string | null;
    hasActiveSubscription?: boolean;
    plan?: {
        id: string;
        name: string;
        slug: string;
        maxGenerationsPerMonth?: number;
        maxProjects?: number;
        hasA3Export?: boolean;
        hasWhiteLabel?: boolean;
    } | null;
    payments?: SubscriptionInvoiceItem[];
    recentPayments?: SubscriptionInvoiceItem[];
    invoices?: SubscriptionInvoiceItem[];
}

/**
 * Cria a assinatura e a cobrança inicial (Pix/Cartão/Boleto).
 */
export async function subscribePlan(payload: SubscribePayload): Promise<SubscribeResponse> {
    try {
        const response = await api.post<SubscribeResponse>('/payments/subscribe', payload);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { error: 'Erro ao processar assinatura' };
    }
}

/**
 * Consulta o status atual de um pagamento via Polling.
 */
export async function getPaymentStatus(paymentId: string): Promise<PaymentStatusResponse> {
    try {
        const response = await api.get<PaymentStatusResponse>(`/payments/${paymentId}/status`);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { error: 'Erro ao consultar status do pagamento' };
    }
}

/**
 * Obtém o status detalhado da assinatura do usuário autenticado e histórico de faturas.
 */
export async function getSubscriptionStatus(): Promise<SubscriptionStatusResponse> {
    try {
        const response = await api.get<SubscriptionStatusResponse>('/payments/subscription');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { error: 'Erro ao consultar status da assinatura' };
    }
}

/**
 * Cancela a assinatura ativa do usuário autenticado.
 */
export async function cancelSubscription(): Promise<{ message: string; subscriptionStatus?: string }> {
    try {
        const response = await api.post<{ message: string; subscriptionStatus?: string }>('/payments/cancel-subscription');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { error: 'Erro ao cancelar assinatura' };
    }
}
