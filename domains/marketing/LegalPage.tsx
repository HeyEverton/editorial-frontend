import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, FileText } from 'lucide-react';
import RunaLogo from '../../shared/brand/RunaLogo';
import { PaperTexture } from '../../shared/brand/AtelierTextures';

interface LegalPageProps {
  type: 'termos' | 'privacidade';
}

const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const isTerms = type === 'termos';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [type]);

  return (
    <div className="min-h-screen bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper font-sans flex flex-col relative">
      <PaperTexture />

      {/* Header */}
      <header className="bg-paper-elevated/95 dark:bg-charcoal-surface/95 backdrop-blur-sm border-b-[1.5px] border-border-subtle dark:border-charcoal-border px-6 sm:px-12 py-5 flex items-center justify-between sticky top-0 z-20">
        <Link to="/" className="flex items-center gap-4 no-underline">
          <RunaLogo variant="horizontal" size={26} />
          <span className="hidden sm:inline font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 border-l border-border-subtle dark:border-charcoal-border pl-4">
            Arquitetura Editorial
          </span>
        </Link>

        <div className="flex items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.14em]">
          <Link
            to={isTerms ? '/privacidade' : '/termos'}
            className="text-ink-secondary dark:text-paper/65 hover:text-ink-primary dark:hover:text-paper transition-colors"
          >
            {isTerms ? 'Política de Privacidade' : 'Termos de Uso'}
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-ink-primary dark:text-paper hover:opacity-70 transition-opacity"
          >
            <ArrowLeft size={14} /> Voltar
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 sm:px-10 py-12 sm:py-16 relative z-10 page-unfold">
        <div className="ui-card rounded-[14px] p-8 sm:p-14 space-y-10">
          <div className="space-y-4 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-8">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.22em] uppercase text-ink-muted dark:text-paper/50">
              {isTerms ? <FileText size={14} /> : <Shield size={14} />}
              <span>{isTerms ? 'DOCUMENTO LEGAL · CDC / BRASIL' : 'CONFORMIDADE LGPD · LEI 13.709/2018'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-normal italic text-ink-primary dark:text-paper leading-tight">
              {isTerms ? 'Termos de Uso' : 'Política de Privacidade'}
            </h1>
            <p className="text-xs text-ink-secondary dark:text-paper/65">
              Última atualização: 2026 · Runa — Arquitetura Editorial (
              <a
                href="mailto:contato@useruna.com"
                className="underline font-medium text-ink-primary dark:text-paper hover:opacity-75"
              >
                contato@useruna.com
              </a>
              )
            </p>
          </div>

          {isTerms ? (
            <div className="space-y-8 text-sm text-ink-secondary dark:text-paper/80 leading-relaxed">
              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  1. Aceitação e Objeto
                </h2>
                <p>
                  Ao criar uma conta, assinar um plano ou utilizar a plataforma{' '}
                  <strong className="text-ink-primary dark:text-paper">Runa — Arquitetura Editorial</strong>, você declara que leu, compreendeu e concorda integralmente com estes Termos de Uso. A Runa oferece software como serviço (SaaS) para estruturação estratégica de conteúdo, edição visual e exportação de documentos editoriais em PDF (A4/A3).
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  2. Planos, Assinaturas e Pagamentos
                </h2>
                <p>
                  Os planos disponíveis (<strong className="text-ink-primary dark:text-paper">Degustação</strong>,{' '}
                  <strong className="text-ink-primary dark:text-paper">Essencial</strong>,{' '}
                  <strong className="text-ink-primary dark:text-paper">Estrategista</strong> e{' '}
                  <strong className="text-ink-primary dark:text-paper">Agência</strong>) possuem limites de gerações, clientes no Cofre, presets, recursos de branding (marca d'água e assinatura tripla), link interativo de aprovação, exportação A3/Mobile e modo White-Label especificados na página de preços no momento da contratação.
                </p>
                <p>
                  As cobranças são processadas pelo gateway de pagamentos{' '}
                  <strong className="text-ink-primary dark:text-paper">Asaas</strong> (via Pix ou Cartão de Crédito), em ciclo mensal recorrente ou anual (com opção de parcelamento quando aplicável). O acesso aos recursos pagos é liberado após a confirmação efetiva do pagamento pela instituição financeira.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  3. Direito de Arrependimento e Cancelamento (CDC)
                </h2>
                <p>
                  Em conformidade com o art. 49 do Código de Defesa do Consumidor, você tem direito ao arrependimento e reembolso integral em até{' '}
                  <strong className="text-ink-primary dark:text-paper">7 (sete) dias corridos</strong> após a contratação inicial, bastando solicitar pelo canal{' '}
                  <a href="mailto:contato@useruna.com" className="underline text-ink-primary dark:text-paper font-medium">
                    contato@useruna.com
                  </a>
                  .
                </p>
                <p>
                  Você pode cancelar sua assinatura recorrente a qualquer momento diretamente na seção{' '}
                  <strong className="text-ink-primary dark:text-paper">Perfil &gt; Minha Assinatura</strong> dentro da plataforma, sem multa ou fidelidade, interrompendo futuras renovações.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  4. Propriedade Intelectual e Uso de IA
                </h2>
                <p>
                  Todo o conteúdo inserido por você (briefings, marcas, textos) e os planejamentos editoriais exportados a partir da sua conta pertencem integralmente a você ou aos seus clientes. A Runa não reivindica titularidade sobre os seus manuscritos.
                </p>
                <p>
                  A estruturação automatizada utiliza motores de inteligência artificial próprios da plataforma. Cabe ao usuário revisar e validar os textos, diretrizes e informações geradas antes da publicação ou entrega comercial a terceiros.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  5. Uso Adequado e Segurança da Conta
                </h2>
                <p>
                  As credenciais de acesso são pessoais e intransferíveis. É vedado compartilhar contas para revenda indevida de acesso, tentar contornar limites técnicos ou automatizar requisições abusivas contra a API da plataforma.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  6. Foro e Contato
                </h2>
                <p>
                  Estes Termos são regidos pelas leis da República Federativa do Brasil. Dúvidas, suporte técnico ou solicitações financeiras podem ser enviados para{' '}
                  <a href="mailto:contato@useruna.com" className="underline text-ink-primary dark:text-paper font-medium">
                    contato@useruna.com
                  </a>
                  .
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-8 text-sm text-ink-secondary dark:text-paper/80 leading-relaxed">
              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  1. Compromisso com a Transparência (LGPD)
                </h2>
                <p>
                  Esta Política de Privacidade descreve como a{' '}
                  <strong className="text-ink-primary dark:text-paper">Runa — Arquitetura Editorial</strong> coleta, utiliza, armazena e protege os seus dados pessoais em conformidade com a Lei Geral de Proteção de Dados Pessoais (
                  <strong className="text-ink-primary dark:text-paper">Lei nº 13.709/2018 — LGPD</strong>).
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  2. Dados Coletados e Finalidade
                </h2>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-ink-primary dark:text-paper">Dados cadastrais e de autenticação:</strong> nome completo, e-mail e senha (armazenada exclusivamente sob hash criptográfico seguro).
                  </li>
                  <li>
                    <strong className="text-ink-primary dark:text-paper">Dados de faturamento e antifraude:</strong> CPF, telefone, CEP e número do endereço, necessários para emissão de cobranças Pix e validação antifraude de Cartão de Crédito junto ao gateway Asaas. Não armazenamos número completo ou CVV do seu cartão de crédito em nossos servidores.
                  </li>
                  <li>
                    <strong className="text-ink-primary dark:text-paper">Projetos e conteúdos editoriais:</strong> os briefings, planejamentos, configurações de layout e assinaturas criadas por você{' '}
                    <strong className="text-ink-primary dark:text-paper">são armazenados no banco de dados da Runa</strong> para permitir que você acesse, edite, organize seu histórico e exporte seus projetos sempre que desejar.
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  3. Processamento com Motores de Inteligência Artificial Próprios
                </h2>
                <p>
                  Para transformar seu briefing em uma arquitetura editorial estruturada, o texto enviado por você nos fluxos de geração com IA é transmitido de forma criptografada (HTTPS/TLS) e processado pelos{' '}
                  <strong className="text-ink-primary dark:text-paper">motores de inteligência artificial próprios da Runa</strong> em infraestrutura de nuvem corporativa isolada, exclusivamente com a finalidade de gerar a resposta do documento solicitado e sem utilização dos seus dados para treinamento de modelos públicos. Recomendamos não inserir dados pessoais sensíveis de terceiros (como documentos civis, dados bancários ou prontuários médicos) nos campos de briefing criativo.
                </p>
              </section>

              <section id="seguranca" className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  4. Armazenamento, Segurança e Compartilhamento
                </h2>
                <p>
                  Adotamos criptografia em trânsito (HTTPS/TLS), controle de acesso autenticado por token JWT, senhas com hash bcrypt e isolamento lógico por usuário. Seus dados são compartilhados apenas com operadores essenciais à prestação do serviço:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-ink-primary dark:text-paper">Asaas Gestão Financeira S.A.:</strong> processamento de pagamentos, emissão de cobranças Pix/Cartão e gestão de assinaturas.
                  </li>
                  <li>
                    <strong className="text-ink-primary dark:text-paper">Infraestrutura de Nuvem e Motores de IA Próprios:</strong> processamento criptografado e isolado dos briefings editoriais para geração do conteúdo estruturado.
                  </li>
                </ul>
                <p>
                  Nunca vendemos ou cedemos seus dados pessoais ou projetos a terceiros para fins publicitários.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-ink-primary dark:text-paper">
                  5. Seus Direitos como Titular (Art. 18 da LGPD)
                </h2>
                <p>
                  Você pode, a qualquer momento: confirmar a existência de tratamento, acessar e corrigir seus dados cadastrais na aba{' '}
                  <strong className="text-ink-primary dark:text-paper">Perfil</strong>, excluir projetos individuais diretamente no Estúdio, ou solicitar a portabilidade e exclusão definitiva da sua conta e dados pessoais pelo e-mail{' '}
                  <a href="mailto:contato@useruna.com" className="underline text-ink-primary dark:text-paper font-medium">
                    contato@useruna.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-7 px-6 sm:px-12 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated/90 dark:bg-charcoal-surface/90 flex flex-wrap justify-between items-center gap-4 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted dark:text-paper/50 relative z-10">
        <span>© 2026 RUNA · TODOS OS DIREITOS RESERVADOS</span>
        <div className="flex gap-6">
          <Link to="/termos" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Termos de Uso
          </Link>
          <Link to="/privacidade" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Privacidade
          </Link>
          <a href="mailto:contato@useruna.com" className="hover:text-ink-primary dark:hover:text-paper transition-colors">
            Contato
          </a>
        </div>
      </footer>
    </div>
  );
};

export default LegalPage;
