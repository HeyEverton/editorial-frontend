import axios from 'axios';
import { normalizeApiBaseUrl, isUnexpectedHtmlResponse } from '../../utils/apiUrl';

// Usar variável de ambiente em produção (normalizada), localhost em desenvolvimento
const API_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
if (import.meta.env.DEV) {
    console.log('API_URL carregada:', API_URL);
}


// Configurar axios
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor de resposta: bloqueia fallback SPA (HTML) disfarçado de 200 OK
api.interceptors.response.use(
    (response) => {
        if (isUnexpectedHtmlResponse(response.data)) {
            return Promise.reject({
                response: {
                    status: 502,
                    data: {
                        error: 'Configuração de API inválida',
                        message:
                            'A API respondeu HTML em vez de JSON. Verifique se VITE_API_URL no deploy aponta para a URL HTTPS do backend (ex: https://seu-backend.up.railway.app/api).',
                    },
                },
            });
        }
        return response;
    },
    (error) => {
        const status = error?.response?.status;
        const reqUrl: string = error?.config?.url || '';
        const isAuthEndpoint =
            reqUrl.includes('/auth/login') ||
            reqUrl.includes('/auth/register') ||
            reqUrl.includes('/auth/forgot-password') ||
            reqUrl.includes('/auth/reset-password');

        if (status === 401 && !isAuthEndpoint) {
            removeToken();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('runa:auth-expired'));
            }
        }
        return Promise.reject(error);
    }
);

// Interceptor para adicionar token em todas as requisições
api.interceptors.request.use(
    (config) => {
        const token = getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Funções de gerenciamento de token
export function getToken(): string | null {
    return localStorage.getItem('auth_token');
}

export function setToken(token: string): void {
    localStorage.setItem('auth_token', token);
}

export function removeToken(): void {
    localStorage.removeItem('auth_token');
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('runa:auth-changed'));
    }
}

export function isAuthenticated(): boolean {
    return !!getToken();
}

// Interface de usuário
export interface User {
    id: string;
    email: string;
    nome?: string;
    phone?: string;
    cpf?: string;
    tokens: number;
    role?: string;
    roleId?: string;
    isSystemAdmin?: boolean;
    subscriptionStatus?: string;
    subscriptionDueDate?: string | null;
    asaasSubscriptionId?: string | null;
    plan?: {
        id: string;
        name: string;
        slug: string;
        isActive?: boolean;
        maxGenerationsPerMonth?: number;
        maxProjects?: number;
        hasA3Export?: boolean;
        hasWhiteLabel?: boolean;
    } | null;
    billingCycle?: string;
    generationsThisMonth?: number;
    totalProjects?: number;
    whatsappApiUrl?: string | null;
    whatsappApiKey?: string | null;
    whatsappApiKeyMasked?: string | null;
    hasWhatsappApiKey?: boolean;
    whatsappInstance?: string | null;
    whatsappNotifyPhone?: string | null;
    whatsappConfigured?: boolean;
}

export interface AuthResponse {
    message: string;
    token: string;
    user: User;
}

// Registrar novo usuário
export async function register(email: string, senha: string, nome?: string): Promise<AuthResponse> {
    try {
        const response = await api.post<AuthResponse>('/auth/register', {
            email,
            senha,
            nome,
        });

        if (!response.data?.token || !response.data?.user) {
            throw {
                response: {
                    data: {
                        message: 'Resposta inválida do servidor ao criar conta. Verifique a configuração de VITE_API_URL.',
                    },
                },
            };
        }

        // Salvar token
        setToken(response.data.token);

        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: error?.message || 'Erro ao registrar usuário' };
    }
}

// Login
export async function login(email: string, senha: string): Promise<AuthResponse> {
    try {
        const response = await api.post<AuthResponse>('/auth/login', {
            email,
            senha,
        });

        if (!response.data?.token || !response.data?.user) {
            throw {
                response: {
                    data: {
                        message: 'Resposta inválida do servidor ao autenticar. Verifique a configuração de VITE_API_URL.',
                    },
                },
            };
        }

        // Salvar token
        setToken(response.data.token);

        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: error?.message || 'Erro ao fazer login' };
    }
}

// Logout
export function logout(): void {
    removeToken();
}

// Verificar token
export async function verifyToken(): Promise<{ user: User }> {
    try {
        const response = await api.get<{ user: User }>('/auth/verify');
        return response.data;
    } catch (error: any) {
        removeToken();
        throw error.response?.data || { message: 'Token inválido' };
    }
}

// Obter dados do usuário atual
export async function getCurrentUser(): Promise<User | null> {
    try {
        const { user } = await verifyToken();
        return user;
    } catch (error) {
        return null;
    }
}

// Atualizar perfil do usuário
export async function updateUserProfile(data: {
    nome?: string;
    email?: string;
    phone?: string;
    cpf?: string;
    senha?: string;
    whatsappApiUrl?: string | null;
    whatsappApiKey?: string | null;
    whatsappInstance?: string | null;
    whatsappNotifyPhone?: string | null;
}): Promise<{ message: string; user: User }> {
    try {
        const response = await api.put<{ message: string; user: User }>('/auth/profile', data);
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao atualizar perfil' };
    }
}

export interface WhatsAppManualSendResponse {
    sent: boolean;
    provider: string;
    link: string;
    message?: string;
    error?: string;
}

// Disparar mensagem manual de WhatsApp (Evolution API configurada ou fallback wa.me)
export async function sendWhatsAppManual(
    toPhone: string,
    text: string
): Promise<WhatsAppManualSendResponse> {
    try {
        const response = await api.post<WhatsAppManualSendResponse>('/whatsapp/send', {
            toPhone,
            message: text,
        });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao enviar mensagem via WhatsApp.' };
    }
}

// Solicitar recuperação de senha
export async function forgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
    try {
        const response = await api.post<{ message: string; resetToken?: string }>('/auth/forgot-password', {
            email,
        });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao solicitar recuperação de senha.' };
    }
}

// Redefinir senha de acesso (via sessão autenticada Bearer ou via token de recuperação)
export async function resetPassword(novaSenha: string, token?: string): Promise<{ message: string; token?: string }> {
    try {
        const response = await api.post<{ message: string; token?: string }>('/auth/reset-password', {
            novaSenha,
            ...(token ? { token } : {}),
        });
        if (response.data.token) {
            setToken(response.data.token);
        }
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Erro ao redefinir a senha.' };
    }
}

export default api;
