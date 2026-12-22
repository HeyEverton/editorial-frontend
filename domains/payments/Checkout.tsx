import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  Lock,
  CreditCard,
  QrCode,
  Copy,
  CheckCircle2,
  ChevronDown,
  Check,
  Wifi,
  User as UserIcon,
  Mail,
  FileText,
  Phone,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
  ShieldCheck,
  KeyRound,
  MapPin,
  Clock,
  LogOut,
} from "lucide-react";
import { getPlanById, BillingCycle } from "../../plans";
import { RunaSelect } from "../../shared/ui";
import RunaLogo from "../../shared/brand/RunaLogo";
import IdeaSparkLoader from "../projects/IdeaSparkLoader";
import { PaperTexture, SketchDotGrid } from "../../shared/brand/AtelierTextures";
import { getCurrentUser, User, setToken, logout, resetPassword } from "../auth/authService";
import { subscribePlan, getPaymentStatus } from "./paymentService";
import { validateCPF, validateEmail, formatCPF, formatPhone, formatCEP, validateCEP } from "../../utils/validators";
import { trackInitiateCheckout, trackPurchase, parseBrazilianPrice } from "../../utils/analytics";

type Step = 1 | 2 | 3;

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Ler a escolha do plano e ciclo via query params (?plan=...&cycle=...) ou sessionStorage
  const [plan] = useState(() => {
    const paramPlan = searchParams.get("plan");
    const storedId = sessionStorage.getItem("selected_plan_id");
    const resolvedId = paramPlan || storedId;
    if (resolvedId) {
      sessionStorage.setItem("selected_plan_id", resolvedId);
    }
    return getPlanById(resolvedId);
  });

  const [cycle] = useState<BillingCycle>(() => {
    const paramCycle = searchParams.get("cycle");
    const storedCycle = sessionStorage.getItem("selected_billing_cycle");
    const resolvedCycle: BillingCycle =
      (paramCycle || storedCycle) === "anual" ? "anual" : "mensal";
    sessionStorage.setItem("selected_billing_cycle", resolvedCycle);
    return resolvedCycle;
  });

  const isAnual = cycle === "anual";
  const displayPrice = isAnual ? plan?.priceAnual || "" : plan?.priceMensal || "";
  const displayPeriod = isAnual ? plan?.periodAnual || "" : plan?.periodMensal || "";

  // Estado do Wizard (Etapa 1, 2, 3)
  const [step, setStep] = useState<Step>(1);
  const [tab, setTab] = useState<"pix" | "credit">("pix");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingCardNotice, setPendingCardNotice] = useState<string | null>(null);

  // Sessão autenticada detectada no checkout
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);

  // Dados de Identificação (Etapa 1)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    cpf: "",
    phone: "",
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Erros de validação
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    cpf?: string;
    phone?: string;
    terms?: string;
    cardNumber?: string;
    cardName?: string;
    expiry?: string;
    cvv?: string;
    postalCode?: string;
    addressNumber?: string;
  }>({});

  // Dados do Cartão de Crédito (Etapa 2 - Aba Cartão)
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [installments, setInstallments] = useState("1");

  // Cadastro de Senha na Etapa 3 (Sucesso)
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Retorno da Cobrança do Asaas
  const [paymentData, setPaymentData] = useState<{
    paymentId?: string;
    subscriptionId?: string;
    pixQrCode?: {
      encodedImage: string;
      payload: string;
    } | null;
  } | null>(null);

  const [copiedCode, setCopiedCode] = useState(false);
  const [pollingActive, setPollingActive] = useState(false);

  // Carregar usuário autenticado para pré-preenchimento (sem limpar sessionStorage no unmount)
  useEffect(() => {
    if (!plan) {
      navigate("/", { replace: true });
      return;
    }

    const planValue = parseBrazilianPrice(cycle === "anual" ? plan.priceAnual : plan.priceMensal);
    trackInitiateCheckout({
      planId: plan.id,
      planName: plan.name,
      cycle,
      value: planValue,
    });

    getCurrentUser().then((user: User | null) => {
      if (user) {
        setLoggedInUser(user);
        setFormData((prev) => ({
          ...prev,
          name: user.nome || prev.name,
          email: user.email || prev.email,
          cpf: user.cpf ? formatCPF(user.cpf) : prev.cpf,
          phone: user.phone ? formatPhone(user.phone) : prev.phone,
        }));
      }
    });
  }, [plan, cycle, navigate]);

  // Disparar conversão de compra (Meta Pixel + GA4 + Google Ads) quando pagamento for confirmado
  useEffect(() => {
    if (step !== 3 || !plan) return;
    const planValue = parseBrazilianPrice(cycle === "anual" ? plan.priceAnual : plan.priceMensal);
    trackPurchase({
      transactionId: paymentData?.paymentId || paymentData?.subscriptionId,
      planId: plan.id,
      planName: plan.name,
      cycle,
      value: planValue,
    });
  }, [step, plan, cycle, paymentData?.paymentId, paymentData?.subscriptionId]);

  // Polling automático para confirmação de pagamento (Pix ou Cartão pendente)
  useEffect(() => {
    let intervalId: any = null;

    if (pollingActive && paymentData?.paymentId && step === 2) {
      intervalId = setInterval(async () => {
        try {
          const res = await getPaymentStatus(paymentData.paymentId!);
          if (res.isPaid || res.status === "RECEIVED" || res.status === "CONFIRMED") {
            setPollingActive(false);
            setPendingCardNotice(null);
            setStep(3);
          }
        } catch (error) {
          console.error("Erro no polling de status de pagamento:", error);
        }
      }, 4000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [pollingActive, paymentData?.paymentId, step]);

  if (!plan) {
    return null;
  }

  // Formatação visual do Cartão de Crédito
  const getMaskedCardNumber = () => {
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length === 0) return "•••• •••• •••• 3492";

    let dynamicMasked = "";
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && i % 4 === 0) dynamicMasked += " ";
      if (i < 12) dynamicMasked += "•";
      else dynamicMasked += digits[i];
    }
    return dynamicMasked;
  };

  const getMaskedName = () => {
    if (!cardName) return "NOME TITULAR";
    return cardName.toUpperCase();
  };

  const getInstallmentOptions = () => {
    const numericPrice = parseFloat(displayPrice.replace(".", "").replace(",", "."));
    if (isNaN(numericPrice) || numericPrice <= 0) {
      return [{ value: "1", label: `1x de R$ ${displayPrice},00 (à vista)` }];
    }

    const options: { value: string; label: string }[] = [];
    const maxInstallments = isAnual ? 12 : numericPrice >= 200 ? 6 : 3;

    for (let i = 1; i <= maxInstallments; i++) {
      const installmentValue = (numericPrice / i).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      options.push({
        value: String(i),
        label: `${i}x de R$ ${installmentValue} ${i === 1 ? "(à vista)" : "sem juros"}`,
      });
    }
    return options;
  };

  const validateStep1 = () => {
    const errors: { name?: string; email?: string; cpf?: string; terms?: string } = {};

    if (!formData.name.trim()) {
      errors.name = "Nome completo é obrigatório";
    }

    if (!formData.email.trim()) {
      errors.email = "E-mail é obrigatório";
    } else if (!validateEmail(formData.email)) {
      errors.email = "Por favor, insira um e-mail válido";
    }

    if (!formData.cpf.trim()) {
      errors.cpf = "CPF é obrigatório para emissão da cobrança";
    } else if (!validateCPF(formData.cpf)) {
      errors.cpf = "CPF inválido. Verifique os números informados";
    }

    if (!acceptedTerms) {
      errors.terms = "Você precisa concordar com os Termos de Uso e a Política de Privacidade para prosseguir.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSwitchAccount = () => {
    logout();
    setLoggedInUser(null);
    setFormData({
      name: "",
      email: "",
      cpf: "",
      phone: "",
    });
    setFormErrors({});
    setErrorMessage(null);
  };

  const handleProceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setPendingCardNotice(null);

    if (!validateStep1()) {
      return;
    }

    setStep(2);
    // NÃO dispara Pix automaticamente: o usuário pode escolher livremente entre Pix e Cartão
  };

  // Gerar cobrança Pix (acionado explicitamente pelo usuário na aba Pix)
  const generatePixCharge = async () => {
    setLoading(true);
    setErrorMessage(null);
    setPendingCardNotice(null);

    try {
      const response = await subscribePlan({
        planId: plan.id,
        billingCycle: cycle,
        billingType: "PIX",
        name: formData.name,
        email: formData.email,
        cpf: formData.cpf.replace(/\D/g, ""),
        phone: formData.phone.replace(/\D/g, ""),
      });

      // Salva o token JWT de auto-login para acesso sem fricção
      if (response.token) {
        setToken(response.token);
      }

      setPaymentData({
        paymentId: response.paymentId,
        subscriptionId: response.subscriptionId,
        pixQrCode: response.pixQrCode,
      });

      if (response.isPaid || response.status === "RECEIVED" || response.status === "CONFIRMED") {
        setPollingActive(false);
        setStep(3);
      } else if (response.paymentId) {
        setPollingActive(true);
      }
    } catch (err: any) {
      console.error("Erro ao gerar Pix:", err);
      setErrorMessage(
        err.message || err.error || "Ocorreu um erro ao gerar a cobrança Pix no gateway."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (newTab: "pix" | "credit") => {
    setTab(newTab);
    setErrorMessage(null);
    setPendingCardNotice(null);
  };

  // Processar Cartão de Crédito e realizar auto-login
  const handleCreditCardPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setPendingCardNotice(null);

    const errors: {
      cardNumber?: string;
      cardName?: string;
      expiry?: string;
      cvv?: string;
      postalCode?: string;
      addressNumber?: string;
      phone?: string;
    } = {};

    const cleanCardNumber = cardNumber.replace(/\D/g, "");
    if (cleanCardNumber.length < 13) {
      errors.cardNumber = "Insira um número de cartão válido";
    }

    if (!cardName.trim()) {
      errors.cardName = "Nome no cartão é obrigatório";
    }

    if (!expiry || expiry.length < 5 || !expiry.includes("/")) {
      errors.expiry = "Validade inválida (MM/AA)";
    }

    const cleanCvv = cvv.replace(/\D/g, "");
    if (cleanCvv.length < 3) {
      errors.cvv = "CVV inválido";
    }

    if (!validateCEP(postalCode)) {
      errors.postalCode = "Informe um CEP válido (8 dígitos)";
    }

    if (!addressNumber.trim()) {
      errors.addressNumber = "Número do endereço é obrigatório";
    }

    const cleanPhone = formData.phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      errors.phone = "Telefone com DDD é obrigatório para antifraude do cartão";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setLoading(true);

    const expiryParts = expiry.split("/");
    const expiryMonth = expiryParts[0].padStart(2, "0");
    let expiryYear = expiryParts[1] || "";
    if (expiryYear.length === 2) expiryYear = "20" + expiryYear;

    try {
      const response = await subscribePlan({
        planId: plan.id,
        billingCycle: cycle,
        billingType: "CREDIT_CARD",
        name: formData.name,
        email: formData.email,
        cpf: formData.cpf.replace(/\D/g, ""),
        phone: cleanPhone,
        ...(isAnual ? { installments: Number(installments) } : {}),
        creditCard: {
          holderName: cardName.toUpperCase(),
          number: cleanCardNumber,
          expiryMonth,
          expiryYear,
          ccv: cleanCvv,
        },
        creditCardHolderInfo: {
          name: cardName.toUpperCase(),
          email: formData.email,
          cpfCnpj: formData.cpf.replace(/\D/g, ""),
          postalCode: postalCode.replace(/\D/g, ""),
          addressNumber: addressNumber.trim(),
          phone: cleanPhone,
        },
      });

      // Salva o token JWT para garantir sessão autenticada
      if (response.token) {
        setToken(response.token);
      }

      setPaymentData({
        paymentId: response.paymentId,
        subscriptionId: response.subscriptionId,
      });

      const confirmed =
        response.isPaid === true ||
        response.status === "CONFIRMED" ||
        response.status === "RECEIVED";

      if (confirmed) {
        setPollingActive(false);
        setStep(3);
      } else {
        setPendingCardNotice(
          "Sua transação foi enviada à operadora do cartão e está em análise/aguardando confirmação. Assim que for aprovada, esta tela avançará automaticamente."
        );
        if (response.paymentId) {
          setPollingActive(true);
        }
      }
    } catch (err: any) {
      console.error("Erro no pagamento por cartão:", err);
      setErrorMessage(
        err.message || err.error || "Transação não autorizada. Verifique os dados do cartão e tente novamente."
      );
    } finally {
      setLoading(false);
    }
  };

  // Cadastrar/Definir Senha de Acesso na Etapa 3
  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("A senha deve conter no mínimo 6 caracteres.");
      return;
    }

    setSavingPassword(true);
    setErrorMessage(null);

    try {
      await resetPassword(newPassword);
      setPasswordSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.message || "Erro ao salvar a nova senha.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCopyPix = () => {
    if (paymentData?.pixQrCode?.payload) {
      navigator.clipboard.writeText(paymentData.pixQrCode.payload);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 3000);
    }
  };

  // -------------------------------------------------------------
  // RENDERIZAÇÃO: ETAPA 3 (SUCESSO)
  // -------------------------------------------------------------
  if (step === 3) {
    return (
      <div className="min-h-screen bg-paper dark:bg-charcoal-bg flex flex-col relative overflow-hidden font-sans text-ink-primary dark:text-paper">
        <PaperTexture />
        <SketchDotGrid opacity={0.05} />

        <header className="flex justify-between items-center py-5 px-6 sm:px-12 border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/90 dark:bg-charcoal-surface/90 backdrop-blur-sm z-10">
          <div
            className="flex items-center cursor-pointer"
            onClick={() => navigate("/")}
          >
            <RunaLogo variant="horizontal" size={28} />
          </div>
          <div className="flex gap-6 sm:gap-8 text-[11px] font-semibold tracking-[0.14em] text-ink-secondary dark:text-paper/65">
            <button
              className="hover:text-ink-primary dark:hover:text-paper transition-colors uppercase"
              onClick={() => navigate("/")}
            >
              Suporte
            </button>
            <button
              className="hover:text-ink-primary dark:hover:text-paper transition-colors uppercase"
              onClick={() => navigate("/elite")}
            >
              Painel
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6 sm:p-8 z-10 page-unfold">
          <div className="bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper rounded-[14px] shadow-ink-md dark:shadow-ink-md-dark p-8 sm:p-12 lg:p-14 max-w-xl w-full flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full border-[1.5px] border-semantic-success/40 bg-semantic-success-bg dark:bg-semantic-success/20 flex items-center justify-center mb-6">
              <CheckCircle2 size={32} className="text-semantic-success dark:text-[#78CCA0]" />
            </div>

            <h1 className="font-display italic text-3xl lg:text-4xl mb-2 text-ink-primary dark:text-paper">
              Pagamento Confirmado!
            </h1>
            <p className="text-ink-secondary dark:text-paper/70 text-sm leading-relaxed max-w-sm mb-6">
              Sua assinatura do plano <strong className="text-ink-primary dark:text-paper">{plan.name}</strong> ({isAnual ? "Anual" : "Mensal"}) está{" "}
              <strong className="text-semantic-success dark:text-[#78CCA0]">ATIVA</strong>. Você já está autenticado.
            </p>

            <div className="bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[10px] p-4 w-full mb-6 text-left text-xs text-ink-secondary dark:text-paper/70 space-y-2.5">
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted dark:text-paper/50 font-medium">Conta Registrada:</span>
                <span className="font-mono font-semibold text-ink-primary dark:text-paper truncate">{formData.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted dark:text-paper/50 font-medium">Plano Contratado:</span>
                <span className="font-semibold text-ink-primary dark:text-paper">{plan.name} ({isAnual ? "Anual" : "Mensal"})</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted dark:text-paper/50 font-medium">Status do Pagamento:</span>
                <span className="font-mono font-bold text-semantic-success dark:text-[#78CCA0] uppercase">Confirmado</span>
              </div>
            </div>

            {/* Bloco para o usuário cadastrar/definir sua senha de acesso futuro */}
            <div className="bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[12px] p-5 w-full mb-8 text-left">
              <div className="flex items-center gap-2 mb-2">
                <KeyRound size={15} className="text-ink-primary dark:text-paper" />
                <h4 className="font-semibold text-[11px] uppercase tracking-[0.12em] text-ink-primary dark:text-paper">
                  Definir sua Senha de Acesso
                </h4>
              </div>
              <p className="text-xs text-ink-secondary dark:text-paper/65 mb-4 leading-relaxed">
                Crie uma senha de acesso para entrar na sua conta (<strong className="text-ink-primary dark:text-paper">{formData.email}</strong>) em outros dispositivos.
              </p>

              {errorMessage && (
                <div className="mb-3 text-xs text-semantic-danger bg-semantic-danger-bg dark:bg-semantic-danger/15 dark:text-[#E88379] p-3 border-[1.5px] border-semantic-danger/35 rounded-[10px]">
                  {errorMessage}
                </div>
              )}

              {passwordSuccess ? (
                <div className="bg-semantic-success-bg dark:bg-semantic-success/15 border-[1.5px] border-semantic-success/35 text-semantic-success dark:text-[#78CCA0] rounded-[10px] p-3 text-xs font-semibold flex items-center gap-2">
                  <Check size={16} /> Senha cadastrada com sucesso! Você pode usá-la no próximo login.
                </div>
              ) : (
                <form onSubmit={handleSetPassword} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    placeholder="Sua senha de acesso (mín. 6 caracteres)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="ui-input flex-1 px-3.5 py-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="btn-runa-primary px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] shrink-0 disabled:opacity-50"
                  >
                    {savingPassword ? "Salvando..." : "Salvar Senha"}
                  </button>
                </form>
              )}
            </div>

            <div className="flex gap-4 mb-6 w-full justify-center">
              <button
                onClick={() => {
                  window.location.href = "/elite";
                }}
                className="btn-runa-primary px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase w-full flex items-center justify-center gap-2"
              >
                Acessar o Painel Principal <ArrowRight size={15} />
              </button>
            </div>

            <div className="w-full h-px bg-border-subtle dark:bg-charcoal-border mb-4" />
            <p className="font-mono text-[10px] font-medium tracking-[0.2em] text-ink-muted dark:text-paper/45 uppercase">
              RUNA · ACESSO LIBERADO AUTOMATICAMENTE
            </p>
          </div>
        </main>
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDERIZAÇÃO: ETAPAS 1 & 2 (WIZARD)
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-paper dark:bg-charcoal-bg flex flex-col relative overflow-hidden font-sans text-ink-primary dark:text-paper">
      <PaperTexture />
      <SketchDotGrid opacity={0.05} />

      <header className="flex justify-between items-center py-5 px-6 sm:px-12 border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/90 dark:bg-charcoal-surface/90 backdrop-blur-sm sticky top-0 z-20">
        <div
          className="flex items-center cursor-pointer"
          onClick={() => navigate("/")}
        >
          <RunaLogo variant="horizontal" size={28} />
        </div>

        {/* Indicador de Etapas do Wizard */}
        <div className="hidden md:flex items-center gap-5 text-xs">
          <div className={`flex items-center gap-2.5 ${step >= 1 ? "text-ink-primary dark:text-paper font-semibold" : "text-ink-muted dark:text-paper/45"}`}>
            <span
              className={`w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center font-mono text-[11px] font-bold transition-all ${
                step >= 1
                  ? "bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark"
                  : "bg-paper-elevated dark:bg-charcoal-surface text-ink-muted dark:text-paper/45 border-border-subtle dark:border-charcoal-border"
              }`}
            >
              1
            </span>
            <span>Identificação</span>
          </div>

          <div className="w-8 h-[1.5px] bg-border-subtle dark:bg-charcoal-border" />

          <div className={`flex items-center gap-2.5 ${step >= 2 ? "text-ink-primary dark:text-paper font-semibold" : "text-ink-muted dark:text-paper/45"}`}>
            <span
              className={`w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center font-mono text-[11px] font-bold transition-all ${
                step >= 2
                  ? "bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark"
                  : "bg-paper-elevated dark:bg-charcoal-surface text-ink-muted dark:text-paper/45 border-border-subtle dark:border-charcoal-border"
              }`}
            >
              2
            </span>
            <span>Pagamento ({tab === "pix" ? "Pix" : "Cartão"})</span>
          </div>

          <div className="w-8 h-[1.5px] bg-border-subtle dark:bg-charcoal-border" />

          <div className={`flex items-center gap-2.5 ${step >= 3 ? "text-ink-primary dark:text-paper font-semibold" : "text-ink-muted dark:text-paper/45"}`}>
            <span
              className={`w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center font-mono text-[11px] font-bold transition-all ${
                step >= 3
                  ? "bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm dark:shadow-ink-sm-dark"
                  : "bg-paper-elevated dark:bg-charcoal-surface text-ink-muted dark:text-paper/45 border-border-subtle dark:border-charcoal-border"
              }`}
            >
              3
            </span>
            <span>Conclusão</span>
          </div>
        </div>

        <div className="flex gap-6 text-[11px] font-semibold tracking-[0.14em] text-ink-secondary dark:text-paper/65">
          <button
            className="hover:text-ink-primary dark:hover:text-paper transition-colors uppercase"
            onClick={() => navigate("/")}
          >
            Contato
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row max-w-6xl mx-auto w-full p-6 sm:p-8 lg:p-14 gap-12 lg:gap-16 lg:items-start items-center relative z-10 page-unfold">
        {/* Resumo do Plano Selecionado */}
        <div className="w-full lg:w-[380px] flex flex-col gap-7 shrink-0">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 mb-2">
              ATELIÊ RUNA · ASSINATURA
            </p>
            <h1 className="font-display italic text-4xl lg:text-5xl mb-2 text-ink-primary dark:text-paper leading-tight">
              Checkout
            </h1>
            <p className="text-ink-secondary dark:text-paper/70 text-sm">
              Conclua sua assinatura na Runa.
            </p>
          </div>

          <div className="bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[14px] shadow-runa-card dark:shadow-runa-card-dark p-7 sm:p-8 flex flex-col">
            <div className="flex justify-between items-start gap-4 mb-6">
              <div>
                <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-ink-muted dark:text-paper/50 mb-2 uppercase">
                  Plano Selecionado
                </div>
                <h2 className="font-display italic text-3xl leading-tight text-ink-primary dark:text-paper">
                  Plano {plan.name}
                  <span className="block text-[11px] font-sans not-italic font-semibold text-ink-secondary dark:text-paper/60 mt-1.5 uppercase tracking-[0.12em]">
                    {isAnual ? "Plano Anual" : "Plano Mensal"}
                  </span>
                </h2>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-ink-muted dark:text-paper/50 mb-2 uppercase">
                  Valor
                </div>
                <div className="flex items-baseline gap-1 text-ink-primary dark:text-paper">
                  <span className="font-display text-lg font-bold">R$</span>
                  <span className="font-display text-3xl font-bold">
                    {displayPrice}
                  </span>
                  <span className="text-xs font-mono text-ink-secondary dark:text-paper/65">{displayPeriod}</span>
                </div>
              </div>
            </div>

            <div className="w-full h-px bg-border-subtle dark:bg-charcoal-border my-5" />

            {/* Benefícios do Plano */}
            <ul className="space-y-3">
              {plan.items.map((feature, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-ink-secondary dark:text-paper/75">
                  <Check size={16} className="mt-0.5 shrink-0 text-semantic-success dark:text-[#78CCA0]" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-3 text-ink-secondary dark:text-paper/70 text-[11px] font-semibold tracking-[0.1em] uppercase">
            <ShieldCheck size={17} className="text-semantic-success dark:text-[#78CCA0] shrink-0" />
            <span>Pagamento Criptografado via Asaas Gateway</span>
          </div>

          <div>
            <a
              href="https://www.asaas.com/sobre-nos"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 border-[1.5px] border-border-subtle dark:border-charcoal-border hover:border-ink-primary dark:hover:border-paper rounded-full px-4 py-2 bg-paper-elevated dark:bg-charcoal-surface text-[10px] font-mono font-medium text-ink-muted dark:text-paper/55 tracking-wider uppercase transition-all"
            >
              <span>processado por</span>
              <span className="flex items-center gap-1.5 font-sans font-bold tracking-tight text-semantic-info dark:text-[#6B96BA]">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 32 32"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="shrink-0"
                >
                  <rect width="32" height="32" rx="8" fill="#0030FF" />
                  <path
                    d="M21.5 22H18.8V20.1H18.9C18.4 20.9 17.3 22.2 15.4 22.2C13.1 22.2 11.6 20.6 11.6 18.3C11.6 15.8 13.4 14.3 16.2 14.2L18.8 14.1V13.6C18.8 12.7 18.2 12.1 17 12.1C15.9 12.1 15 12.5 14.2 13.1L13.3 11.5C14.4 10.7 15.8 10.3 17.3 10.3C19.9 10.3 21.5 11.6 21.5 13.7V22ZM18.8 17.1L17 17.2C15.6 17.3 14.7 18 14.7 19.1C14.7 20.1 15.5 20.8 16.6 20.8C18.1 20.8 18.8 19.7 18.8 18.5V17.1Z"
                    fill="white"
                  />
                </svg>
                <span className="font-extrabold text-[12px] tracking-tight">
                  asaas
                </span>
              </span>
            </a>
          </div>
        </div>

        {/* Card Principal do Wizard */}
        <div className="flex-1 w-full max-w-[560px] bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[14px] shadow-runa-card dark:shadow-runa-card-dark flex flex-col overflow-hidden">
          {/* Mensagem de Erro Global */}
          {errorMessage && (
            <div className="m-6 mb-0 p-4 bg-semantic-danger-bg dark:bg-semantic-danger/15 border-[1.5px] border-semantic-danger/35 rounded-[10px] text-semantic-danger dark:text-[#E88379] text-xs flex items-start gap-3">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-0.5 uppercase tracking-wider text-[11px]">Erro no processamento</p>
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Abas de Navegação / Etapas */}
          <div className="flex border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/50 dark:bg-charcoal-hover/50">
            {step === 1 ? (
              <div className="flex-1 py-4.5 py-4 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-ink-primary dark:text-paper relative">
                <UserIcon size={14} />
                1. Seus Dados Pessoais
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink-primary dark:bg-paper" />
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleTabChange("pix")}
                  className={`flex-1 py-4 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors relative ${
                    tab === "pix"
                      ? "text-ink-primary dark:text-paper bg-paper-elevated dark:bg-charcoal-surface"
                      : "text-ink-muted dark:text-paper/45 hover:text-ink-primary dark:hover:text-paper"
                  }`}
                >
                  <QrCode size={14} />
                  Pix Instantâneo
                  {tab === "pix" && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink-primary dark:bg-paper" />}
                </button>
                <button
                  onClick={() => handleTabChange("credit")}
                  className={`flex-1 py-4 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors relative ${
                    tab === "credit"
                      ? "text-ink-primary dark:text-paper bg-paper-elevated dark:bg-charcoal-surface"
                      : "text-ink-muted dark:text-paper/45 hover:text-ink-primary dark:hover:text-paper"
                  }`}
                >
                  <CreditCard size={14} />
                  Cartão de Crédito
                  {tab === "credit" && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink-primary dark:bg-paper" />}
                </button>
              </>
            )}
          </div>

          <div className="p-7 sm:p-10 lg:p-11 flex-1 flex flex-col">
            {/* -------------------------------------------------------------
                ETAPA 1: DADOS DO USUÁRIO
               ------------------------------------------------------------- */}
            {step === 1 && (
              <form onSubmit={handleProceedToStep2} className="space-y-5 max-w-[420px] mx-auto w-full">
                <div className="mb-2">
                  <h3 className="font-display italic text-2xl text-ink-primary dark:text-paper mb-1">
                    Identificação
                  </h3>
                  <p className="text-xs text-ink-secondary dark:text-paper/65">
                    Insira seus dados para gerar a cobrança e associar sua assinatura.
                  </p>
                </div>

                {loggedInUser && (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-subtle/70 dark:bg-charcoal-hover/70">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50">
                        Assinando como
                      </p>
                      <p className="text-xs font-medium text-ink-primary dark:text-paper truncate">
                        {loggedInUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border text-[11px] font-semibold text-ink-secondary dark:text-paper/80 hover:text-ink-primary dark:hover:text-paper hover:bg-paper-elevated dark:hover:bg-charcoal-surface transition-colors"
                    >
                      <LogOut size={12} />
                      Usar outra conta
                    </button>
                  </div>
                )}

                {/* Campo: Nome Completo */}
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1.5">
                    <UserIcon size={12} /> Nome Completo
                  </label>
                  <input
                    type="text"
                    placeholder="Seu nome completo"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                    }}
                    className={`ui-input w-full px-3.5 py-2.5 text-sm ${
                      formErrors.name ? "!border-semantic-danger" : ""
                    }`}
                  />
                  {formErrors.name && (
                    <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.name}</span>
                  )}
                </div>

                {/* Campo: E-mail */}
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1.5">
                    <Mail size={12} /> E-mail
                  </label>
                  <input
                    type="email"
                    placeholder="seu@email.com"
                    value={formData.email}
                    readOnly={Boolean(loggedInUser)}
                    onChange={(e) => {
                      if (loggedInUser) return;
                      setFormData({ ...formData, email: e.target.value });
                      if (formErrors.email) setFormErrors({ ...formErrors, email: undefined });
                    }}
                    className={`ui-input w-full px-3.5 py-2.5 text-sm ${
                      formErrors.email ? "!border-semantic-danger" : ""
                    } ${loggedInUser ? "opacity-75 cursor-not-allowed" : ""}`}
                  />
                  {formErrors.email && (
                    <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.email}</span>
                  )}
                </div>

                {/* Campo: CPF (Obrigatório para Asaas) */}
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1.5">
                    <FileText size={12} /> CPF <span className="text-semantic-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    value={formData.cpf}
                    onChange={(e) => {
                      const formatted = formatCPF(e.target.value);
                      setFormData({ ...formData, cpf: formatted });
                      if (formErrors.cpf) setFormErrors({ ...formErrors, cpf: undefined });
                    }}
                    maxLength={14}
                    className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono ${
                      formErrors.cpf ? "!border-semantic-danger" : ""
                    }`}
                  />
                  {formErrors.cpf ? (
                    <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.cpf}</span>
                  ) : (
                    <span className="text-[11px] text-ink-muted dark:text-paper/45 mt-1.5 block">
                      Obrigatório pelo Banco Central para a cobrança.
                    </span>
                  )}
                </div>

                {/* Campo: Telefone */}
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1.5">
                    <Phone size={12} /> Telefone / WhatsApp{" "}
                    <span className="text-ink-muted dark:text-paper/45 text-[10px] normal-case tracking-normal">(obrigatório para cartão)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="(00) 00000-0000"
                    value={formData.phone}
                    onChange={(e) => {
                      const formatted = formatPhone(e.target.value);
                      setFormData({ ...formData, phone: formatted });
                      if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                    }}
                    maxLength={15}
                    className="ui-input w-full px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>

                {/* Aceite LGPD / Termos */}
                <div className="pt-2">
                  <label className="flex items-start gap-3 cursor-pointer text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        if (formErrors.terms) setFormErrors({ ...formErrors, terms: undefined });
                      }}
                      className="ui-checkbox mt-0.5"
                    />
                    <span>
                      Li e concordo com os{" "}
                      <Link to="/termos" target="_blank" className="text-ink-primary dark:text-paper font-semibold underline hover:opacity-70">
                        Termos de Uso
                      </Link>{" "}
                      e a{" "}
                      <Link to="/privacidade" target="_blank" className="text-ink-primary dark:text-paper font-semibold underline hover:opacity-70">
                        Política de Privacidade
                      </Link>{" "}
                      (LGPD) da Runa.
                    </span>
                  </label>
                  {formErrors.terms && (
                    <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.terms}</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn-runa-primary w-full py-4 mt-4 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
                >
                  Continuar para Pagamento <ArrowRight size={15} />
                </button>
              </form>
            )}

            {/* -------------------------------------------------------------
                ETAPA 2: FORMAS DE PAGAMENTO (PIX & CARTÃO DE CRÉDITO)
               ------------------------------------------------------------- */}
            {step === 2 && (
              <div className="w-full">
                {/* Botão de voltar para a etapa 1 */}
                <div className="w-full flex items-center justify-between mb-6 gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setPollingActive(false);
                      setPendingCardNotice(null);
                      setStep(1);
                    }}
                    className="text-xs text-ink-secondary dark:text-paper/70 hover:text-ink-primary dark:hover:text-paper flex items-center gap-1.5 uppercase tracking-[0.1em] font-semibold transition-colors"
                  >
                    <ArrowLeft size={14} /> Alterar dados cadastrais
                  </button>
                  <span className="font-mono text-[10px] font-medium tracking-wider text-ink-primary dark:text-paper bg-paper-subtle dark:bg-charcoal-hover border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-full px-3 py-1">
                    {formData.name.split(" ")[0]} ({formData.email})
                  </span>
                </div>

                {/* --- ABA 1: PIX INSTANTÂNEO --- */}
                {tab === "pix" && (
                  <div className="flex flex-col items-center max-w-[400px] mx-auto w-full">
                    {loading ? (
                      <div className="py-14 flex flex-col items-center text-center gap-4">
                        <IdeaSparkLoader compact size={56} />
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-secondary dark:text-paper/70">
                          Gerando QR Code Pix...
                        </p>
                      </div>
                    ) : !paymentData?.pixQrCode ? (
                      <div className="py-8 flex flex-col items-center text-center w-full space-y-6">
                        <div className="w-20 h-20 rounded-full bg-paper dark:bg-charcoal-bg border-[1.5px] border-border-subtle dark:border-charcoal-border flex items-center justify-center shadow-runa-card dark:shadow-runa-card-dark">
                          <QrCode size={34} className="text-ink-primary dark:text-paper" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="font-display italic text-2xl text-ink-primary dark:text-paper">
                            Pagamento via Pix
                          </h3>
                          <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed max-w-xs mx-auto">
                            Aprovação instantânea. Clique abaixo para emitir o QR Code oficial do plano{" "}
                            <strong className="text-ink-primary dark:text-paper">{plan.name}</strong> ({isAnual ? "Anual" : "Mensal"}) no valor de{" "}
                            <strong className="text-ink-primary dark:text-paper font-mono">R$ {displayPrice}</strong>.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={generatePixCharge}
                          disabled={loading}
                          className="btn-runa-primary w-full py-4 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <QrCode size={15} /> Gerar QR Code Pix
                        </button>
                        <p className="text-[11px] text-ink-muted dark:text-paper/50">
                          Prefere pagar no cartão? Basta alternar para a aba Cartão de Crédito acima.
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Exibição do QR Code Imagem Dinâmico */}
                        <div className="w-64 h-64 border-[1.5px] border-ink-primary dark:border-paper rounded-[14px] p-4 bg-white flex flex-col items-center justify-center relative shadow-ink-sm dark:shadow-ink-sm-dark">
                          {paymentData.pixQrCode.encodedImage ? (
                            <img
                              src={`data:image/png;base64,${paymentData.pixQrCode.encodedImage}`}
                              alt="QR Code Pix"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-paper text-ink-muted p-4 text-center rounded-[10px]">
                              <QrCode size={48} className="mb-2 text-ink-muted/60" />
                              <span className="text-xs">QR Code indisponível</span>
                            </div>
                          )}
                        </div>

                        <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-secondary dark:text-paper/70 mt-6 mb-6 text-center uppercase leading-relaxed">
                          Aponte a câmera do seu aplicativo bancário para o QR Code
                        </p>

                        {/* Código Copia e Cola */}
                        <div className="w-full">
                          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                            Código Pix Copia e Cola
                          </label>
                          <div className="flex bg-paper dark:bg-charcoal-bg p-1.5 pl-3 h-12 items-center border-[1.5px] border-border-input dark:border-charcoal-border rounded-[10px] gap-2">
                            <input
                              type="text"
                              readOnly
                              value={paymentData.pixQrCode.payload || "Carregando..."}
                              className="bg-transparent border-none focus:outline-none text-xs text-ink-secondary dark:text-paper/75 w-full font-mono truncate"
                            />
                            <button
                              onClick={handleCopyPix}
                              className="btn-runa-primary h-full px-4 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase shrink-0"
                            >
                              {copiedCode ? (
                                <>
                                  <Check size={12} /> Copiado!
                                </>
                              ) : (
                                <>
                                  <Copy size={12} /> Copiar
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="w-full h-px bg-border-subtle dark:bg-charcoal-border my-7" />

                        {/* Status em Tempo Real / Polling */}
                        <div className="flex items-center gap-3 text-[11px] font-mono font-semibold tracking-[0.1em] text-semantic-success dark:text-[#78CCA0] uppercase bg-semantic-success-bg dark:bg-semantic-success/15 px-4 py-3 border-[1.5px] border-semantic-success/35 rounded-[10px]">
                          <span className="w-2.5 h-2.5 rounded-full bg-semantic-success animate-ping"></span>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Aguardando pagamento Pix...</span>
                        </div>

                        <p className="text-[11px] text-ink-muted dark:text-paper/50 text-center mt-3">
                          Você será redirecionado automaticamente assim que o banco confirmar o pagamento.
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* --- ABA 2: CARTÃO DE CRÉDITO --- */}
                {tab === "credit" && (
                  <div className="flex flex-col max-w-[400px] mx-auto w-full">
                    {pendingCardNotice && (
                      <div className="mb-6 p-4 bg-semantic-warning-bg dark:bg-semantic-warning/15 border-[1.5px] border-semantic-warning/35 rounded-[10px] text-semantic-warning dark:text-[#E5A95C] text-xs flex items-start gap-3">
                        <Clock size={16} className="shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-semibold uppercase tracking-[0.12em] text-[10px]">Pagamento em processamento</p>
                          <p className="leading-relaxed">{pendingCardNotice}</p>
                        </div>
                      </div>
                    )}

                    {/* Visual de Cartão de Crédito Papel & Nanquim */}
                    <div className="w-full aspect-[1.586/1] bg-ink-primary text-paper rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 shadow-ink-md dark:shadow-ink-md-dark p-6 flex flex-col justify-between self-center mb-8 relative overflow-hidden transition-all">
                      <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full border border-paper/10 pointer-events-none" />
                      <div className="absolute -right-2 -top-2 w-24 h-24 rounded-full border border-paper/10 pointer-events-none" />

                      <div className="flex justify-between items-start relative z-10">
                        <RunaLogo variant="wordmark" size={22} className="!text-paper" />
                        <Wifi size={20} className="rotate-90 opacity-65 text-paper" />
                      </div>

                      <div className="relative z-10 mt-4">
                        <div className="text-lg tracking-[0.22em] font-mono opacity-95 mb-4 text-center text-paper">
                          {getMaskedCardNumber()}
                        </div>
                        <div className="flex justify-between items-end gap-4">
                          <div className="text-xs font-semibold tracking-[0.14em] uppercase opacity-85 text-paper truncate max-w-[200px]">
                            {getMaskedName()}
                          </div>
                          <div className="font-mono text-[11px] font-medium tracking-widest opacity-85 flex gap-3 text-paper shrink-0">
                            <span>{expiry || "MM/AA"}</span>
                            {cvv && <span>CVV: {cvv}</span>}
                          </div>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleCreditCardPayment} className="space-y-5" autoComplete="off">
                      {/* Número do Cartão */}
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                          Número do Cartão
                        </label>
                        <input
                          type="text"
                          placeholder="0000 0000 0000 0000"
                          value={cardNumber}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
                            let formatted = "";
                            for (let i = 0; i < raw.length; i++) {
                              if (i > 0 && i % 4 === 0) formatted += " ";
                              formatted += raw[i];
                            }
                            setCardNumber(formatted);
                            if (formErrors.cardNumber) setFormErrors({ ...formErrors, cardNumber: undefined });
                          }}
                          maxLength={19}
                          autoComplete="off"
                          className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono ${
                            formErrors.cardNumber ? "!border-semantic-danger" : ""
                          }`}
                        />
                        {formErrors.cardNumber && (
                          <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.cardNumber}</span>
                        )}
                      </div>

                      {/* Nome no Cartão */}
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                          Nome como impresso no Cartão
                        </label>
                        <input
                          type="text"
                          placeholder="NOME COMO CONSTA NO CARTÃO"
                          value={cardName}
                          onChange={(e) => {
                            setCardName(e.target.value.toUpperCase());
                            if (formErrors.cardName) setFormErrors({ ...formErrors, cardName: undefined });
                          }}
                          autoComplete="off"
                          className={`ui-input w-full px-3.5 py-2.5 text-sm ${
                            formErrors.cardName ? "!border-semantic-danger" : ""
                          }`}
                        />
                        {formErrors.cardName && (
                          <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.cardName}</span>
                        )}
                      </div>

                      {/* Validade e CVV */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                            Validade (MM/AA)
                          </label>
                          <input
                            type="text"
                            placeholder="MM/AA"
                            value={expiry}
                            onChange={(e) => {
                              let v = e.target.value.replace(/\D/g, "").slice(0, 4);
                              if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                              setExpiry(v);
                              if (formErrors.expiry) setFormErrors({ ...formErrors, expiry: undefined });
                            }}
                            maxLength={5}
                            autoComplete="off"
                            className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono ${
                              formErrors.expiry ? "!border-semantic-danger" : ""
                            }`}
                          />
                          {formErrors.expiry && (
                            <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.expiry}</span>
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                            CVV
                          </label>
                          <input
                            type="password"
                            placeholder="•••"
                            value={cvv}
                            onChange={(e) => {
                              setCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                              if (formErrors.cvv) setFormErrors({ ...formErrors, cvv: undefined });
                            }}
                            maxLength={4}
                            autoComplete="off"
                            className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono tracking-widest ${
                              formErrors.cvv ? "!border-semantic-danger" : ""
                            }`}
                          />
                          {formErrors.cvv && (
                            <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.cvv}</span>
                          )}
                        </div>
                      </div>

                      {/* Endereço de Cobrança (Antifraude Real) */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1">
                            <MapPin size={11} /> CEP <span className="text-semantic-danger">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="00000-000"
                            value={postalCode}
                            onChange={(e) => {
                              setPostalCode(formatCEP(e.target.value));
                              if (formErrors.postalCode) setFormErrors({ ...formErrors, postalCode: undefined });
                            }}
                            maxLength={9}
                            className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono ${
                              formErrors.postalCode ? "!border-semantic-danger" : ""
                            }`}
                          />
                          {formErrors.postalCode && (
                            <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.postalCode}</span>
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                            Número <span className="text-semantic-danger">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: 240 ou S/N"
                            value={addressNumber}
                            onChange={(e) => {
                              setAddressNumber(e.target.value);
                              if (formErrors.addressNumber) setFormErrors({ ...formErrors, addressNumber: undefined });
                            }}
                            maxLength={15}
                            className={`ui-input w-full px-3.5 py-2.5 text-sm ${
                              formErrors.addressNumber ? "!border-semantic-danger" : ""
                            }`}
                          />
                          {formErrors.addressNumber && (
                            <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.addressNumber}</span>
                          )}
                        </div>
                      </div>

                      {/* Telefone do Titular (caso não tenha sido preenchido na Etapa 1) */}
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2 flex items-center gap-1">
                          <Phone size={11} /> Telefone do Titular <span className="text-semantic-danger">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="(11) 99999-9999"
                          value={formData.phone}
                          onChange={(e) => {
                            setFormData({ ...formData, phone: formatPhone(e.target.value) });
                            if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                          }}
                          maxLength={15}
                          className={`ui-input w-full px-3.5 py-2.5 text-sm font-mono ${
                            formErrors.phone ? "!border-semantic-danger" : ""
                          }`}
                        />
                        {formErrors.phone && (
                          <span className="text-[11px] font-medium text-semantic-danger mt-1.5 block">{formErrors.phone}</span>
                        )}
                      </div>

                      {/* Parcelamento (apenas para ciclo Anual; Mensal exibe cobrança recorrente) */}
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary dark:text-paper/70 mb-2">
                          {isAnual ? "Opções de Parcelamento" : "Modalidade de Cobrança"}
                        </label>
                        {isAnual ? (
                          <RunaSelect
                            value={String(installments)}
                            onValueChange={(val) => setInstallments(val)}
                            options={getInstallmentOptions()}
                            aria-label="Opções de Parcelamento"
                            size="md"
                          />
                        ) : (
                          <div className="w-full border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg rounded-[10px] px-4 py-3 text-xs text-ink-secondary dark:text-paper/75 font-medium">
                            Cobrança mensal recorrente —{" "}
                            <strong className="text-ink-primary dark:text-paper font-mono">R$ {displayPrice}/mês</strong>
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-runa-primary w-full py-4 mt-4 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Processando Pagamento...
                          </>
                        ) : (
                          <>
                            <Lock size={14} /> Confirmar Pagamento
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="py-7 px-6 sm:px-12 mt-auto flex flex-wrap justify-between items-center gap-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/80 dark:bg-charcoal-surface/80 relative z-10">
        <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-ink-secondary dark:text-paper/65 uppercase">
          © 2026 RUNA. Todos os direitos reservados.
        </p>
        <div className="flex gap-6 font-mono text-[10px] font-medium tracking-[0.12em] text-ink-muted dark:text-paper/50 uppercase">
          <Link to="/termos" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Termos de Serviço
          </Link>
          <Link to="/privacidade" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Política de Privacidade
          </Link>
          <Link to="/privacidade" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Segurança
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default Checkout;
