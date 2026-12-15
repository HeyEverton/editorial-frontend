import React, { useState, useEffect, FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { login, register, forgotPassword, resetPassword } from './authService';
import { trackCompleteRegistration } from '../../utils/analytics';
import RunaLogo from '../../shared/brand/RunaLogo';
import { PaperTexture, SketchDotGrid } from '../../shared/brand/AtelierTextures';
import styles from './Login.module.css';

interface LoginProps {
    onLoginSuccess?: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
    const [searchParams] = useSearchParams();
    const urlResetToken = searchParams.get('resetToken') || searchParams.get('token') || '';
    const urlMode = searchParams.get('mode');

    const [mode, setMode] = useState<AuthMode>(() => {
        if (urlResetToken) return 'reset';
        if (urlMode === 'register') return 'register';
        if (urlMode === 'forgot') return 'forgot';
        return 'login';
    });

    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [novaSenha, setNovaSenha] = useState('');
    const [resetToken, setResetToken] = useState(urlResetToken);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (urlResetToken) {
            setResetToken(urlResetToken);
            setMode('reset');
            // Remove o token sensível da barra de endereço / histórico do navegador imediatamente
            try {
                const cleanUrl = new URL(window.location.href);
                cleanUrl.searchParams.delete('resetToken');
                cleanUrl.searchParams.delete('token');
                window.history.replaceState({}, document.title, `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
            } catch {
                // ignora se history API indisponível
            }
        }
    }, [urlResetToken]);

    const switchMode = (nextMode: AuthMode) => {
        setMode(nextMode);
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (mode === 'login') {
            if (!email.trim() || !senha) {
                setError('Por favor, preencha seu e-mail e sua senha.');
                return;
            }

            setLoading(true);
            try {
                const response = await login(email.trim(), senha);
                const displayName = response?.user?.nome || response?.user?.email || email.trim();
                setSuccess(`Bem-vindo, ${displayName}!`);

                setTimeout(() => {
                    if (onLoginSuccess) {
                        onLoginSuccess();
                    }
                }, 800);
            } catch (err: any) {
                setError(err.message || err.error || 'Erro ao fazer login. Verifique suas credenciais.');
            } finally {
                setLoading(false);
            }
            return;
        }

        if (mode === 'register') {
            if (!nome.trim() || !email.trim() || !senha) {
                setError('Por favor, preencha nome, e-mail e senha.');
                return;
            }
            if (senha.length < 6) {
                setError('A senha deve ter no mínimo 6 caracteres.');
                return;
            }

            setLoading(true);
            try {
                const response = await register(email.trim(), senha, nome.trim());
                trackCompleteRegistration('email');
                const displayName = response?.user?.nome || response?.user?.email || nome.trim();
                setSuccess(`Conta criada com sucesso! Bem-vindo, ${displayName}.`);

                setTimeout(() => {
                    if (onLoginSuccess) {
                        onLoginSuccess();
                    }
                }, 900);
            } catch (err: any) {
                setError(err.message || err.error || 'Não foi possível criar a conta. Verifique os dados informados.');
            } finally {
                setLoading(false);
            }
            return;
        }

        if (mode === 'forgot') {
            if (!email.trim()) {
                setError('Por favor, informe o e-mail cadastrado na sua conta.');
                return;
            }

            setLoading(true);
            try {
                const response = await forgotPassword(email.trim());
                setSuccess(
                    response.message ||
                        'Se o e-mail estiver cadastrado, enviamos as instruções e o link de recuperação para sua caixa de entrada.'
                );
            } catch (err: any) {
                setError(err.message || err.error || 'Erro ao solicitar recuperação de senha.');
            } finally {
                setLoading(false);
            }
            return;
        }

        if (mode === 'reset') {
            if (!resetToken.trim()) {
                setError('Informe o token de recuperação recebido no seu e-mail.');
                return;
            }
            if (!novaSenha || novaSenha.length < 6) {
                setError('A nova senha deve ter no mínimo 6 caracteres.');
                return;
            }

            setLoading(true);
            try {
                const response = await resetPassword(novaSenha, resetToken.trim());
                setSuccess(response.message || 'Senha redefinida com sucesso! Redirecionando...');

                if (response.token) {
                    setTimeout(() => {
                        if (onLoginSuccess) {
                            onLoginSuccess();
                        }
                    }, 1000);
                } else {
                    setTimeout(() => {
                        setNovaSenha('');
                        setResetToken('');
                        switchMode('login');
                    }, 1500);
                }
            } catch (err: any) {
                setError(err.message || err.error || 'Token inválido ou expirado. Solicite uma nova recuperação.');
            } finally {
                setLoading(false);
            }
        }
    };

    const subtitleByMode: Record<AuthMode, string> = {
        login: 'ARQUITETURA EDITORIAL · ACESSO AO ESTÚDIO',
        register: 'CRIAR CONTA GRATUITA · RUNA STUDIO',
        forgot: 'RECUPERAÇÃO DE CHAVE DE ACESSO',
        reset: 'DEFINIR NOVA SENHA DE ACESSO',
    };

    return (
        <div className={styles.container}>
            <PaperTexture />
            <SketchDotGrid opacity={0.06} />
            <div className={styles.card}>
                <div className={styles.header}>
                    <Link to="/" className={styles.brandRow}>
                        <RunaLogo variant="stacked" size={68} />
                    </Link>
                    <p className={styles.subtitle}>{subtitleByMode[mode]}</p>
                </div>

                {/* Navegação rápida entre Entrar / Criar Conta */}
                {(mode === 'login' || mode === 'register') && (
                    <div className="flex gap-1.5 p-1 bg-paper-subtle dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[10px] mb-6">
                        <button
                            type="button"
                            onClick={() => switchMode('login')}
                            className={`flex-1 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] rounded-[8px] transition-all duration-150 ${
                                mode === 'login'
                                    ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary shadow-ink-sm'
                                    : 'text-ink-secondary dark:text-paper/60 hover:text-ink-primary dark:hover:text-paper'
                            }`}
                        >
                            Entrar
                        </button>
                        <button
                            type="button"
                            onClick={() => switchMode('register')}
                            className={`flex-1 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] rounded-[8px] transition-all duration-150 ${
                                mode === 'register'
                                    ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary shadow-ink-sm'
                                    : 'text-ink-secondary dark:text-paper/60 hover:text-ink-primary dark:hover:text-paper'
                            }`}
                        >
                            Criar Conta
                        </button>
                    </div>
                )}

                {error && <div className={styles.error}>{error}</div>}
                {success && <div className={styles.success}>{success}</div>}

                <form className={styles.form} onSubmit={handleSubmit}>
                    {mode === 'register' && (
                        <div className={styles.formGroup}>
                            <label className={styles.label} htmlFor="nome">
                                Nome Completo
                            </label>
                            <input
                                id="nome"
                                type="text"
                                className={styles.input}
                                placeholder="Seu nome completo"
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                                disabled={loading}
                                autoComplete="name"
                                autoFocus
                            />
                        </div>
                    )}

                    {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
                        <div className={styles.formGroup}>
                            <label className={styles.label} htmlFor="email">
                                {mode === 'forgot'
                                    ? 'E-mail cadastrado na conta'
                                    : 'Identificação (E-mail)'}
                            </label>
                            <input
                                id="email"
                                type="email"
                                className={styles.input}
                                placeholder="editor@useruna.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                autoComplete="email"
                                autoFocus={mode !== 'register'}
                            />
                        </div>
                    )}

                    {(mode === 'login' || mode === 'register') && (
                        <div className={styles.formGroup}>
                            <label className={styles.label} htmlFor="senha">
                                {mode === 'register' ? 'Crie sua Senha (mín. 6 caracteres)' : 'Chave de Acesso (Senha)'}
                            </label>
                            <input
                                id="senha"
                                type="password"
                                className={styles.input}
                                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                disabled={loading}
                                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                            />
                        </div>
                    )}

                    {mode === 'reset' && (
                        <>
                            <div className={styles.formGroup}>
                                <label className={styles.label} htmlFor="resetToken">
                                    Token de Recuperação
                                </label>
                                <input
                                    id="resetToken"
                                    type="text"
                                    className={styles.input}
                                    placeholder="Cole o token recebido por e-mail"
                                    value={resetToken}
                                    onChange={(e) => setResetToken(e.target.value)}
                                    disabled={loading}
                                    autoFocus={!urlResetToken}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label} htmlFor="novaSenha">
                                    Nova Senha de Acesso
                                </label>
                                <input
                                    id="novaSenha"
                                    type="password"
                                    className={styles.input}
                                    placeholder="Mínimo 6 caracteres"
                                    value={novaSenha}
                                    onChange={(e) => setNovaSenha(e.target.value)}
                                    disabled={loading}
                                    autoComplete="new-password"
                                    autoFocus={!!urlResetToken}
                                />
                            </div>
                        </>
                    )}

                    <button
                        type="submit"
                        className={styles.button}
                        disabled={loading}
                    >
                        {loading
                            ? 'Processando...'
                            : mode === 'login'
                            ? 'Entrar'
                            : mode === 'register'
                            ? 'Criar Conta Gratuita'
                            : mode === 'forgot'
                            ? 'Enviar Instruções de Recuperação'
                            : 'Redefinir Senha'}
                    </button>
                </form>

                {/* Ações secundárias com contraste legível em Light e Dark Mode */}
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-white/10 flex flex-col gap-2.5 text-[11px]">
                    {mode === 'login' && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => switchMode('forgot')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline text-left"
                            >
                                Esqueci minha senha
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('register')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline text-right"
                            >
                                Não tem conta? Criar gratuitamente
                            </button>
                        </div>
                    )}

                    {mode === 'register' && (
                        <div className="flex flex-col gap-2">
                            <p className="text-[10px] text-gray-500 dark:text-white/40 leading-relaxed">
                                Ao criar uma conta, você concorda com nossos{' '}
                                <Link to="/termos" className="text-gray-700 dark:text-white/70 hover:text-black dark:hover:text-white underline">
                                    Termos de Uso
                                </Link>{' '}
                                e{' '}
                                <Link to="/privacidade" className="text-gray-700 dark:text-white/70 hover:text-black dark:hover:text-white underline">
                                    Política de Privacidade
                                </Link>
                                .
                            </p>
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline text-left"
                            >
                                ← Já tenho uma conta. Entrar
                            </button>
                        </div>
                    )}

                    {mode === 'forgot' && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline"
                            >
                                ← Voltar para o Login
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('reset')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline"
                            >
                                Já tenho o token →
                            </button>
                        </div>
                    )}

                    {mode === 'reset' && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline"
                            >
                                ← Voltar para o Login
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('forgot')}
                                className="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors underline"
                            >
                                Solicitar novo token
                            </button>
                        </div>
                    )}
                </div>

                <div className={styles.footer}>
                    RUNA LABS · v2.0 · ATELIÊ SEGURO
                </div>
            </div>
        </div>
    );
};

export default Login;
