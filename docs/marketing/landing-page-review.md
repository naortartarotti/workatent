# Revisão crítica da landing page do Workatent

Data: 2026-11-16 · Modo: marketing (somente leitura no código; nenhum arquivo de código ou i18n foi alterado)

Base da análise: `src/features/landing/components/*`, `src/app/(marketing)/*`, `src/i18n/messages/en/landing.json` (fr e pt só checados por amostragem), `src/features/landing/metadata.ts`, `docs/strategy/market-and-positioning.md`, `docs/strategy/decisions.md` (RD-008, RD-011, RD-012), `docs/product/roadmap.md`, `docs/content/voice-and-tone.md`. Não consegui abrir `localhost:3000`; o código é a fonte da verdade.

Legenda: ⚖️ = precisa de advogado. `[DECISÃO]` = depende de decisão do usuário. `[TODO: fonte]` = precisa de dado real. Nada aqui foi publicado.

---

## 0. Resumo executivo

1. **A home page tem só quatro blocos: hero, faixa de nichos, uma frase de impacto e quatro cartões que mandam o visitante para outras páginas.** Tudo o que convence (como funciona, privacidade, comissões, FAQ) está em páginas separadas. O visitante que chega pelo hero e não clica em nada vê o botão final de cadastro sem ter lido uma única prova ou resposta a objeção. O conteúdo já existe em `landing.json` (`how`, `sides`, `privacy`, `commissions`, `facts`, `faq`), mas a home não o renderiza.
2. **O headline é bonito, mas não diz o que o produto é, para quem é, nem o que muda.** "Your candidates. Their jobs. One shared win." não menciona split, rede, Canadá nem risco. O posicionamento aprovado pelo strategist ("Split placements, without the risk") não aparece em lugar nenhum.
3. **A copy tem três promessas que o próprio projeto já marcou como problema**: "Free to start" (RD-012), "Create your workspace" (RD-011 decidiu tirar o substantivo) e "trusted bench" (o guia de voz diz que é o limite). Há também "one marketplace", que contradiz "rede privada" e o item "Not doing: public candidate marketplace" do roadmap.
4. **Zero prova real.** Sem depoimentos, sem logos, sem números de rede. Os "fatos" (`facts`: "0", "100%", "3 idiomas") são autorreferentes e estão só em /commissions. A faixa de nichos ("Roles recruiters place together") sugere atividade que ainda não existe e inclui nichos (construção, saúde, jurídico, executive search) que a estratégia diz que NÃO são o foco.
5. **As objeções reais de um recrutador (roubo de candidato, ownership, calote, "e se o parceiro me fizer backdoor?") não são respondidas na home.** O diferencial mais forte do produto, "o candidato confirma no próprio link", quase não aparece.
6. **O preço está escondido.** O visitante vê "45/45/10" e "Workatent 10%", mas nenhuma conta com dinheiro real, e o hero diz "Free to start". Isso trava o convite ao grupo fundador (roadmap: "we can't recruit members without telling them the price").
7. **Público indefinido:** "recruiters" genérico. A estratégia é clara (independentes e boutiques de 1 a 15 recrutadores, corredor Montréal-Toronto, bilíngue). A página nunca diz "Canadá" e quase não usa o fr-CA como argumento.
8. **O rodapé declara "Terms and Privacy Policy are drafts pending legal review"** em todas as páginas. Para um produto cuja promessa é confiança, isso derruba a credibilidade no momento do cadastro.

---

## 1. Pontos fracos e como corrigir (ordenados por impacto em conversão)

Cada item: o que está errado (com citação) → por que prejudica → correção.

### 1. A home não convence: falta o miolo de persuasão (impacto: muito alto)

**Hoje:** `home-page.tsx` renderiza `Hero`, `Marquee`, `Statement`, `Explore`. O `Explore` ("Everything you need to know, one page at a time.") é um menu em forma de cartões. As seções `how`, `sides`, `privacy`, `commissions`, `facts` e `faq` do JSON estão em páginas internas.

**Por que prejudica:** a maioria dos visitantes de uma landing não clica em páginas internas. Quem decide em um dia (o dono de boutique, segundo o strategist) precisa ver o fluxo, a regra do dinheiro e a resposta ao "e se me passarem a perna?" na mesma rolagem. Hoje o único argumento antes do CTA final é a frase "Statement", que é boa, mas é só a dor.

**Correção:** trazer para a home uma versão curta de cada bloco (ver seção 2), cada uma com link "Saiba mais" para a página detalhada. As páginas internas continuam existindo para SEO e para quem quer aprofundar. O `Explore` vira rodapé de navegação, não o corpo da página.

### 2. Headline e subtítulo não dizem o que é, para quem e por quê (impacto: muito alto)

**Hoje:**
- H1: "Your candidates. / Their jobs. / One shared win."
- Eyebrow: "The private referral network for recruiters"
- Subtítulo: "Workatent matches the candidates sitting in your pipeline with open roles from partner agencies. Nothing leaves your hands until you say so, and every placement ends in a clear, auditable split."

**Por que prejudica:**
- O H1 é uma frase de efeito sem substantivo de categoria. Em 5 segundos, um recrutador que não conhece o Workatent não sabe se é ATS, job board ou rede de split.
- "Referral network" não é o termo que recrutadores usam. Eles dizem **split placement**, **split fee**, **fee split**, "split with another recruiter". O documento de posicionamento já define a frase curta: **"Split placements, without the risk."**
- O subtítulo promete "nothing leaves your hands until you say so", mas o diferencial do produto é que o candidato também diz sim (link de confirmação do candidato). O texto vende só a metade do controle.
- "Auditable" e "clear" são adjetivos, não benefícios.

**Correção (en), duas opções para teste A/B:**

Opção A (clareza de categoria):
- Eyebrow: `Split placements for independent and boutique recruiters`
- H1: `Split placements, without the risk.`
- Subtítulo: `Workatent matches the candidates you can't place with the open jobs of other agencies, and the other way around. Nobody sees a name until the candidate says yes, and the fee split is agreed before any work starts.`

Opção B (mantém o ritmo da frase atual, adiciona a categoria):
- H1: `Your candidates. Their jobs. Split placements, without the risk.` (as duas primeiras linhas viram abertura, a terceira vira a promessa)
- Subtítulo igual ao da opção A.

Observações:
- "The other way around" cobre o lado de quem tem a vaga (P3), que hoje some do hero.
- "Nobody sees a name until the candidate says yes" só pode ser publicado se a confirmação pelo candidato for o caminho padrão. O roadmap descreve também um caminho de "autorização registrada" pelo recrutador. Proposta: "until the candidate agrees to it" e pedir ao PM para confirmar que a frase é verdadeira nos dois caminhos; se não for, usar "Nothing is shared without the candidate's authorization on record".
- Nome do botão: ver ponto 6.

**Versões para fr-CA e pt-BR (a validar pelo time de localização):**
- fr-CA: `Le partage d'honoraires, sans les mauvaises surprises.` (ou `Des placements partagés, sans risque.`)
- pt-BR: `Split de comissão entre recrutadores, sem risco.` ("split" é usado no mercado brasileiro; evitar "divisão de comissão" no H1 por soar contábil.)

### 3. Promessas e termos que o próprio projeto já classificou como problema (impacto: alto)

| Onde | Texto atual | Problema | Correção |
|---|---|---|---|
| `hero.note` | "Free to start · No candidate data shared without authorization" | RD-012 recomenda trocar: "Free to start" sugere plano pago depois e parece isca. O modelo real é success fee, sem assinatura (RD-008, `[DECISÃO]` pendente) | `No subscription · Workatent earns only when a placement pays out` (texto recomendado em RD-012). Até o usuário decidir RD-008/RD-012, a alternativa mínima é remover "Free to start" e deixar só "No candidate data shared without authorization" |
| `hero.primary`, `cta.primary` | "Create your workspace" | RD-011 (decidido): "Organization" é o único substantivo do produto e os CTAs primários **devem tirar o substantivo**. O pt também diz "Criar seu workspace". O público (independentes) pensa em "minha agência/minha mesa", não em "workspace" | `Join the network` (en), `Rejoindre le réseau` (fr), `Entrar na rede` (pt). Se o cadastro virar candidatura (N5), usar `Apply to join` / `Poser ma candidature` / `Candidatar-se` |
| `sides.eyebrow` | "Two sides, one marketplace" | "Marketplace" contradiz "rede privada" e o roadmap ("Not doing: public candidate marketplace or blasts") | `Two sides, one private network` |
| `sides.jobOwner.title` | "Fill roles faster with a trusted bench." | O guia de voz diz que "trusted bench" é o limite do aceitável (evitar "bench"). "Trusted" sem verificação de membros (N5 ainda não construído) é promessa que o estratégico mandou evitar ("verified members") | `Fill hard roles faster, with candidates already matched to your job.` |
| `cta.title` | "Your next placement is already in someone else's pipeline." | Boa, mas é afirmação de fato que depende de liquidez (hoje não há rede). Soa como garantia | `Your next placement could be in someone else's pipeline.` ou manter a frase atual só depois do grupo fundador atingir densidade mínima de vagas |

### 4. Prova e confiança: não há nenhuma prova real, e a que existe é autorreferente (impacto: alto)

**Hoje:**
- Nenhum depoimento, logo, número de rede, caso de uso, nome de fundador.
- `facts`: "0 candidate details shared before authorization", "45/45/10 default commission split", "3 languages", "100% of ledger entries auditable". São propriedades do produto escritas como números, e "100% auditable" é tautologia (o que é um livro-razão que não é auditável?). Aparecem só em /commissions.
- `marquee`: "Roles recruiters place together" com 10 nichos. Não há colocações ainda (a estratégia define fase 0: 30 a 50 orgs fundadoras). A frase afirma atividade inexistente. Além disso, a estratégia diz que saúde, construção e executive search "resist" ao matching anonimizado ou trazem complexidade de licença; o piloto é software/dados, finanças e bilíngue FR/EN.
- Cartões flutuantes do hero (score 92, "3 candidates fit", "45 · 45 · 10") e a imagem de banco de fotos ("Two recruiters celebrating a successful placement with a high five") parecem resultado real e não são. O rodapé ainda diz "Photos: Unsplash".
- `privacy.mock`: "Head of Finance · Montréal / 4 partner candidates match". É ilustração e não está identificada como tal.

**Por que prejudica:** recrutadores desconfiam por profissão. Frases vagas ("trusted", "auditable") sem nada concreto atrás soam como marketing de SaaS. E qualquer afirmação que pareça estatística e não seja verdadeira é risco de credibilidade e, em alguns casos, legal.

**Correção:**
1. **Rotular as ilustrações**: pequeno texto "Exemplo ilustrativo" / "Illustrative example" nos cartões do hero e no mock de privacidade.
2. **Trocar a faixa de nichos** por uma faixa honesta, por exemplo "Founding cohort: software & data, finance & accounting, bilingual FR/EN roles" (os três nichos do RD-001), com o título "Starting with" em vez de "Roles recruiters place together". Os demais nichos saem até haver vagas.
3. **Substituir `facts` por garantias de processo verificáveis**, sem fingir métrica: "Nada é compartilhado sem autorização registrada", "O split é fixado antes de qualquer trabalho", "Cada passo fica registrado e pode ser revisado". Ou remover o formato de número grande.
4. **Prova social só quando houver** (ver seção 3: coletar depoimentos do grupo fundador, contador "X organizações fundadoras" só com número real `[TODO: fonte]`).
5. **Rosto humano**: bloco "Quem está por trás" com fundador(a) e experiência real em recrutamento `[TODO: fonte: bio e foto do fundador]`. Em rede de confiança entre recrutadores, isso pesa mais do que qualquer selo.
6. **Trocar fotos de banco** por capturas reais do produto (tela de Oportunidades, "Why this match", ledger). Existem no produto e mostram o que é entregue; ver seção 3.

### 5. Objeções do recrutador não respondidas na home (impacto: alto)

Objeções, o que a página diz hoje e a resposta que falta:

| Objeção | Hoje | Resposta honesta que deve aparecer |
|---|---|---|
| "Vão roubar meu candidato / fazer backdoor?" | Só "Nothing leaves your hands until you say so" e FAQ "Can other agencies see my candidates?" | Parceiros veem só contagem anonimizada. O nome só é revelado numa submissão a uma vaga específica, com campos que você escolhe. O candidato recebe um link e confirma. O sistema registra quem apresentou primeiro. **Não prometer "proteção contra backdoor" ou "ownership protegido" como garantia**: o próprio strategist lista isso em "claims to avoid", e hoje a data de ownership é exibida mas não é imposta (N3, aceito apenas localmente, ainda não publicado). Fraseado seguro: "Fica registrado quem apresentou quem, quando e com qual autorização, e há um caminho de disputa." (confirmar com PM o que estará no ar no lançamento). |
| "E se o mesmo candidato estiver nas duas bases?" | Nada | Existe verificação de duplicidade e "primeira apresentação confirmada vence" (N1, aceito localmente). Falar disso só depois do push hospedado; marcar como "em breve" até lá. |
| "Vou receber minha parte?" | "No funds move through Workatent" (FAQ/commissions) e ledger "Projected → Payable → Paid" | A resposta honesta é complexa. Dizer claramente: o dinheiro não passa pelo Workatent; o cliente paga a agência da vaga, que repassa a sua parte; o Workatent registra cada etapa e mostra se está atrasado. Explicar o que acontece se não pagar (disputa; sanções no regulamento da rede, N10). Não prometer "you'll always get paid". |
| "Quem é o parceiro? Confio?" | "Trusted bench" | Hoje não há curadoria de membros (N5 não começou). Prometer só quando existir: "Membros aprovados e com licença verificada" ⚖️ (RD-010). Até lá, falar de **regras da rede** (N10, aceito com condições, não lançado) em vez de "trusted". |
| "Qual a minha parte? Quanto o Workatent leva?" | Cartão 45/45/10 sem exemplo | Tabela com exemplo em dinheiro (ver ponto 6). |
| "Meu cliente não pode vazar" | Nada | O nome do cliente da vaga é confidencial (campo interno, N3). Falar disso quando estiver no ar. |
| "Já faço splits por WhatsApp/LinkedIn. Por que mudar?" | Nada. A estratégia diz que o concorrente real é o split informal | Seção "Splits informais vs Workatent" (ver seção 2). |

**Atenção para a coerência com a roadmap:** N1, N2, N3, N9 e N10 estão "built and applied locally only"; o launch gate ainda não foi cumprido. Qualquer frase de marketing sobre esses recursos só vai ao ar quando o recurso estiver no ambiente hospedado. Sugestão de rótulo "Coming at launch" em um bloco de "Em breve" para itens ainda não publicados, em vez de afirmar no presente.

### 6. Preço e conta do split ausentes (impacto: alto, bloqueado por decisão)

**Hoje:** o visitante vê "45 · 45 · 10" no hero, "Workatent 10%" em /commissions e nada sobre custo para entrar. O hero diz "Free to start". FAQ: "10% to Workatent". Não há conta com dinheiro. O strategist avisa: 10% está no topo do mercado (Top Echelon cobra cerca de 3% de cada lado mais mensalidade) e só se sustenta com valor claro.

**Por que prejudica:** recrutadores calculam de cabeça. Um 10% sem exemplo parece caro; uma conta com valores reais mostra que é um 50/50 com taxa dividida. E esconder o preço adia a objeção para o momento do cadastro ou do primeiro split.

**Correção `[DECISÃO]` RD-008, RD-012:**
- Bloco "Preço" na home com o exemplo (aritmética do documento de estratégia, rotulada como ilustração): `Vaga de C$100.000 com fee de 20% = C$20.000. Cada recrutador recebe C$9.000. O Workatent recebe C$2.000, só quando a colocação é paga.`
- Frase de modelo: `Sem assinatura. O Workatent só ganha quando uma colocação é paga.` (sujeito a RD-008/009: se a cobrança for diferente, trocar.)
- Taxa de membro fundador (5% por 12 meses para as primeiras 50 orgs, RD-008): usar como oferta no CTA do grupo fundador **somente depois da decisão do usuário**. Marcar no texto `[TODO: confirmar RD-008]`.
- Não comparar números com Top Echelon, NPA ou SplitFee na página pública sem fonte atual; os dados do documento são marcados como desatualizados ou não verificados.

### 7. Público e proposta por persona pouco claros (impacto: médio-alto)

**Hoje:** "recruiters" e "agencies" genéricos; a única menção de lugar é "Montréal" no mock de privacidade. Os dois lados (`sides`) existem no JSON, mas só em /how-it-works.

**Por que prejudica:** a copy tenta servir todos e não fala com ninguém. O público do piloto (independentes e boutiques de 1 a 15 pessoas, Montréal-Toronto, FR/EN) tem dores específicas: sem tempo para BD, já foram vítimas de backdoor, perseguem pagamento.

**Correção:**
- Eyebrow e subtítulo mencionarem "independent and boutique recruiters" e "Canada".
- Seção "Para quem" com 3 cartões curtos, um por persona do strategist:
  - **Recrutador independente (Isabelle):** `Your database has candidates you'll never place. Let them work for you.` (adaptar para o tom do produto.)
  - **Dono de boutique (Marc):** `Turn your team's idle database into split revenue, without exposing a single name.`
  - **Quem tem a vaga (Priya):** `Get pre-screened candidates, confirmed by the candidate, before you share a thing about the role.`
- Fr-CA como argumento explícito: `Disponible en français (Canada), English et Português (Brésil).` Hoje o fato "3 languages" fica escondido em /commissions. Nenhuma rede de split concorrente oferece fr-CA nativo, segundo o strategist (verificar antes de comparar).
- Não falar em "executive search", "construção", "saúde" como alvo (estratégia: "Not first").

### 8. Estratégia de CTA (impacto: médio-alto)

**Hoje:** CTA primário "Create your workspace" (hero e final), secundário "See how it works" (hero) e "Sign in" (final). Nav: "Get started". Não há CTA de baixo compromisso. O link "Sign in" no CTA final ocupa o lugar de um segundo argumento.

**Problemas:**
- Rótulos contradizem RD-011 (ver ponto 3).
- Se o lançamento é para um grupo fundador **curado** (N5, RD-002), "Create your workspace... in minutes" promete acesso imediato que a rede não vai dar. Cria expectativa errada e leads que não serão aprovados.
- Um único tipo de ação: quem ainda não confia não tem para onde ir (não há newsletter, demo, guia).
- O texto do botão não diz o que acontece depois.

**Correção:**
- Primário: `Apply for founding membership` (en), `Poser ma candidature` (fr), `Candidatar-se ao grupo fundador` (pt), **quando N5 existir**. Até lá: `Join the network`.
- Microcopy abaixo do botão: `Takes about 5 minutes. No subscription.` (trocar "about 5 minutes" por tempo medido `[TODO: medir]`).
- Secundário de baixo compromisso: `See how a split works` (rola até o fluxo na própria home) ou `Download the split-fee checklist` (isca digital, ver seção 3).
- CTA final com 1 botão. `Sign in` fica no nav, não no bloco de conversão.
- Rastrear separadamente cliques em hero, meio e final (eventos de analytics) para saber onde a conversão acontece.

### 9. Rodapé jurídico, termos e privacidade (impacto: médio-alto, ⚖️)

**Hoje:** `footer.legal`: "Terms and Privacy Policy are drafts pending legal review." Nenhum link para Termos, Política de Privacidade ou Regras da Rede. A página /privacy é uma explicação do produto, não uma política.

**Por que prejudica:** o aviso entrega "ainda não estamos prontos" na hora da decisão e a ausência de links impede quem quer ler antes de se cadastrar (principalmente em Québec, com Lei 25).

**Correção:**
- Remover o aviso do rodapé público quando os textos estiverem aprovados (N7, ⚖️). Antes disso, o ambiente de produção não deveria estar divulgado: o aviso só faz sentido em pré-lançamento.
- Adicionar links `Terms`, `Privacy Policy`, `Network Rules`, `Contact` no rodapé. Texto legal ⚖️: **não escrevi nem alterei**.
- Não afirmar "hosted in Canada", "Law 25 compliant", "PIPEDA compliant" ou "verified licences" até N8/N7/RD-010 estarem fechados.

### 10. Jargão técnico e linguagem de produto onde deveria ter benefício (impacto: médio)

| Chave | Texto atual | Problema | Proposta |
|---|---|---|---|
| `privacy.features.isolation.body` | "Row-level security keeps every organization's data inside its own space." | "Row-level security" é termo de desenvolvedor. Recrutador lê "segurança"? | `Each agency's data stays in its own space. Other agencies can't browse it.` |
| `how.steps.four.body` | "The commission flows through a versioned ledger: projected, payable, paid." | "Versioned ledger" é jargão. | `Each step of the fee is recorded: expected, ready to pay, paid.` |
| `commissions.ledger.payableBody` | "Client payment verified by the platform" | O leitor entende que o Workatent verifica o pagamento do cliente. Se o dinheiro não passa por ele, como "verifica"? Pode ser lido como garantia de pagamento | Ver com PM/Strategist o que é verificado. Proposta: `Client payment reported and confirmed` e explicar no FAQ quem confirma o quê |
| `facts.d.label` | "of ledger entries auditable" | Tautologia | Remover |
| `hero.card.matchLabel`, band names | "Strong match / Partial / Not eligible" | Consistente com o glossário (`labels.band.*`). Manter | — |
| FAQ `d` | "Results come with an indicative score and a readable explanation, so you decide, not the algorithm." | Boa frase. Manter | Usar também no hero de "How it works" |

### 11. SEO (impacto: médio, cresce com o tempo)

Estado atual (`metadata.ts` e `landing.json`): título e descrição por página, canonical, Open Graph, Twitter card, `sitemap.ts`, `robots.ts` e `opengraph-image.jpg` existem.

Problemas e correções:
- **Descrição da home passa de 155 caracteres** (cerca de 170): "Match your private candidates to other recruiters' open jobs. Nothing is shared until you authorize it, and every placement ends in an auditable 45/45/10 commission split." Proposta (≈150): `Split placements without the risk. Match your candidates to partner agencies' jobs, share nothing until authorized, and split the fee 45/45/10.` Contar os caracteres de cada idioma ao aplicar; o pt está igualmente longo.
- **Título da home** ("Workatent · The private referral network for recruiters", 56 caracteres) usa "referral network", que não é o termo de busca. Proposta: `Workatent · Split-fee network for recruiters` ou `Split placement network for recruiters · Workatent` (verificar ≤ 60).
- **Palavras-chave reais** (a validar com ferramenta de volume de busca `[TODO: fonte]`): "split fee recruiting", "split placement network", "recruiter split fee platform", "recruiter to recruiter split", "how to split a placement fee", "backdoor hire recruiter"; fr: "partage d'honoraires recrutement", "placement partagé recruteur"; pt: "split de comissão recrutamento", "parceria entre recrutadores".
- **Hierarquia de títulos:** o H1 do hero é três linhas poéticas sem termo de busca. Aplicar a opção A do ponto 2 resolve parte disso.
- **Sem JSON-LD.** Adicionar `Organization` e `FAQPage` (na /faq e no bloco de FAQ da home) e `SoftwareApplication`. Os dados estruturados só podem refletir o que está na página.
- **Sem alternates por idioma (`hreflang`).** Verificar se fr e pt têm URLs próprias; se o idioma é decidido por cookie ou cabeçalho, as versões fr/pt não são indexadas separadamente, o que desperdiça o diferencial do fr-CA. Decisão técnica para frontend (mudança de estrutura de rotas).
- **Imagem OG:** conferir texto alternativo e se mostra o nome Workatent (arquivo único; considerar por idioma).
- **Conteúdo para busca orgânica:** hoje só 4 páginas. Os recrutadores pesquisam "como funciona um split fee", "o que é backdoor", "contrato de split". Conteúdo educativo (ver seção 3, blog/guias) é o caminho de aquisição de baixo custo.

### 12. Fluxo, tamanho e experiência da página (impacto: médio)

- A frase `Statement` (`statement.text`, 3 frases, ~45 palavras) é revelada palavra a palavra com rolagem (`lp-word`). É um bom momento de marca, mas ocupa `py-24 sm:py-36` com texto de 3,9rem: pode virar 2 a 3 telas em celular antes de qualquer prova. Reduzir o tamanho, ou fundir a frase com o hero (como subtítulo da "dor").
- Animações (`lp-rise`, `lp-float`, `lp-marquee`, `lp-kenburns`, reveal): conferir `prefers-reduced-motion` em `globals.css`. Se não houver, é problema de acessibilidade e de desempenho percebido.
- A faixa de nichos rola sozinha (marquee). Texto em movimento é difícil de ler e de pausar; a mesma informação em lista estática é melhor.
- Três cartões flutuantes + foto de banco no hero disputam atenção com o CTA em celular. Testar substituir a foto por uma captura real do produto (tela de Oportunidades com o score e o "Why this match").
- Alt texts: `hero.imageAlt` descreve uma cena de comemoração que é decorativa. Marcar como decorativa (`alt=""`) ou descrever o conteúdo informativo.
- Comprimento de fr (+20 a 30%) e pt: o H1 em `clamp(3rem,6.1vw,5.5rem)` com `leading-[0.9]` pode quebrar mal em fr. Testar em 375 px.

### 13. Problemas menores de texto e consistência

- `how.subtitle`: "Four steps. Each one is explicit, permissioned and recorded." "Permissioned" é jargão; propor `Four steps. Each one needs your approval and leaves a record.`
- `explore.title`: "Everything you need to know, one page at a time." Promete totalidade e entrega só quatro links. Se o `Explore` for mantido como navegação: `Go deeper.`
- `hero.card.anonBody`: "3 candidates fit · identities hidden". Consistente com o produto. Manter.
- Pt `hero.primary`: "Criar seu workspace" mistura inglês com a decisão RD-011. Corrigir junto com o en.
- Pt `hero.note`: "Comece grátis". Mesmo problema de "Free to start".
- `footer.photos`: "Photos: Unsplash". Fora do rodapé se as fotos forem trocadas por capturas de produto.
- `nav.faq` e `faq` têm página própria e FAQ na home não existe; a pergunta mais comum antes do cadastro (preço) não está no FAQ. Itens novos na seção 3.

---

## 2. Nova estrutura proposta

### 2.1 Home page: seção por seção

A ordem segue o raciocínio de um recrutador cético: o que é → é para mim? → como funciona → é seguro? → quanto custa? → posso confiar? → agora.

| # | Seção | Objetivo | Conteúdo principal | Fonte de conteúdo |
|---|---|---|---|---|
| 1 | **Hero** | Dizer o que é, para quem, e dar o primeiro CTA | H1 "Split placements, without the risk." ou variante B; subtítulo (ponto 2); CTA `Join the network` + secundário `See how a split works` (âncora); linha de preço (após RD-012); cartões do hero rotulados "Exemplo". Trocar a foto de banco por captura do produto | Novo; `hero.*` |
| 2 | **Faixa "Starting with"** | Foco honesto de nichos e região | "Software & data · Finance & accounting · Bilingual FR/EN roles · Montréal – Toronto" em lista estática | Novo; substitui `marquee` |
| 3 | **O problema (2 colunas)** | Reconhecimento imediato da dor | "Candidatos que você não consegue colocar" / "Vagas que você não consegue preencher". Fechamento com a frase atual de `statement`, em tamanho menor | `statement.text` dividido em 2 |
| 4 | **Como funciona em 4 passos** | Mostrar o produto, reduzir incerteza | Os 4 passos existentes, com capturas reais do produto em cada passo: importar candidatos (CSV, ATS, planilha), matching com "Why this match", submissão com campos escolhidos, ledger | `how.steps.*` + capturas |
| 5 | **Dois lados** | Falar com quem tem o candidato e com quem tem a vaga | `sides.owner` e `sides.jobOwner` (corrigidos nos pontos 3 e 5) | `sides.*` |
| 6 | **Privado até o candidato dizer sim** | Principal diferencial e resposta ao medo de roubo | O mock "4 partner candidates match, nome e contato ocultos" + link de confirmação do candidato + registro de quem apresentou primeiro. Rótulo "Exemplo". Texto sem jargão (ponto 10) | `privacy.*` |
| 7 | **A conta do split** | Transparência de preço | Gráfico 45/45/10 + exemplo em C$ + linha "Sem assinatura" + ledger em 3 passos. "Nenhum dinheiro passa pelo Workatent" com explicação clara de quem paga quem | `commissions.*` + exemplo |
| 8 | **Splits informais vs Workatent** | Atacar o concorrente real | Tabela de 5 a 6 linhas: acordo (e-mail vs termos fixados), anonimato, registro, duplicidade, cobrança, esforço. Sem nomes de concorrentes e sem números de terceiros | Estratégia §2.1, §3 |
| 9 | **Funcionalidades que já existem** | Mostrar profundidade (seção 3.1) | 6 cartões: importação de currículo por IA, importação de vaga, conectores (Greenhouse, Lever, Ashby, Workable, Google Sheets, CSV), API pública, pipeline, equipe e funções | Código: `src/features/connectors/catalog.ts` etc. |
| 10 | **Prova** | Confiança | Hoje: bio do fundador e "Por que criamos o Workatent". Depois: depoimentos e primeiras colocações do grupo fundador. Contador de organizações só com número real | `[TODO: fonte]` |
| 11 | **Grupo fundador** | Urgência real e CTA principal | Quem é elegível, o que ganha (taxa reduzida `[DECISÃO]` RD-008), quantas vagas existem (só com número real), o que acontece após candidatar-se (aprovação de 5 dias úteis, N5) | RD-008, N5 |
| 12 | **FAQ (8 a 10 perguntas)** | Remover as últimas objeções | Itens existentes + novos (seção 3.3). Marcado com `FAQPage` JSON-LD | `faq.*` |
| 13 | **CTA final** | Converter | 1 botão. Frase final corrigida. Remover "Sign in" do bloco | `cta.*` |
| 14 | **Rodapé** | Navegação e confiança | Links para Termos, Privacidade, Regras da Rede, Contato; seletor de idioma visível. Sem "drafts pending legal review" | `footer.*` ⚖️ |

Tamanho: o resultado são ~13 blocos. Para não ficar longo demais, manter cada bloco curto (um título, uma frase, no máximo 4 itens) e usar âncoras no nav (`How it works`, `Privacy`, `Pricing`, `FAQ`) em vez de páginas separadas.

### 2.2 Outras páginas de marketing

| Página | Recomendação |
|---|---|
| `/how-it-works` | **Manter e expandir** como página de aprofundamento (SEO e vendas). Acrescentar passo a passo do ponto de vista de quem tem a vaga, capturas de tela e o fluxo do candidato (link de confirmação). Na home vira resumo. |
| `/privacy` | **Renomear para `/security`** ou "Privacy and trust" (o nome atual se confunde com Política de Privacidade). Manter a explicação do produto; criar à parte `/legal/privacy-policy` ⚖️ para o documento legal. |
| `/commissions` | **Renomear para `/pricing`** (ou `/pricing-and-commissions`). "Pricing" é o termo que o visitante procura e é indexável. Incluir o exemplo em C$, o ledger e a tabela de "o que acontece se..." (partner não paga, candidato recusa, disputa). Remover os `facts` autorreferentes. |
| `/faq` | **Manter**, com `FAQPage` JSON-LD, e também resumida na home. |
| **Novas** | `/for-agencies` (dono de boutique), `/for-independent-recruiters` (opcional, pode ser âncora da home), `/network-rules` (quando N10 e o texto jurídico estiverem aprovados ⚖️), `/founding-members` (landing do grupo fundador, destino de campanhas), `/resources` (guias e isca digital). |
| `/sign-up` | Fora do escopo, mas deve repetir a promessa do botão (se o CTA for "Apply", a tela deve ser de candidatura). |

---

## 3. O que adicionar

### 3.1 Funcionalidades que existem no produto e não aparecem na landing

Só incluí itens com evidência no código ou em docs de produto. Conferir com o PM antes de publicar.

| Funcionalidade | Evidência | Como mostrar |
|---|---|---|
| **Importar candidatos por CSV, planilha ou currículo (com IA)** | `src/features/candidates/resume-ai.ts`, `csv.ts`, `components/resume-import.tsx`; strategy §3 ("Resume and job import also work with AI") | Captura da importação + texto `Add 400 candidates in minutes, not afternoons.` só se o tempo for medido `[TODO: medir]`. |
| **Importar vaga colando a descrição** (requisitos sugeridos) | `features/jobs/import/`, `job-import.tsx`; já citado em `sides.jobOwner.points.a` | Cartão "Cole a descrição, revise os requisitos." |
| **Conectores**: Greenhouse, Lever, Ashby, Workable (quadros de vagas), Google Sheets, CSV, Workatent API | `src/features/connectors/catalog.ts` | Faixa "Traga suas vagas e candidatos sem redigitar" com os nomes. **Não** citar Bullhorn, JobAdder, Loxo ou Recruit CRM: estão em "Later" (L1). Dizer exatamente o que cada conector sincroniza (vagas ou candidatos), conforme `catalog.ts`. |
| **Explicação do match ("Why this match") e bandas Strong/Partial/Not eligible** | `features/matching/*`, `score-ring.tsx`, `opportunity-card.tsx`; `sides.owner.points.b` | Captura do cartão de oportunidade. É o "momento uau" do produto. |
| **Matching em dois sentidos com contagem anonimizada para quem tem a vaga** | Strategy §3 (wins 2) | Mock já existente em `privacy.mock`, mover para a home. |
| **Quadro do pipeline** (interviews, offers, hire) | `features/pipeline/components/pipeline-board.tsx` | Captura. Cuidado: o roadmap diz "no full ATS". Apresentar como acompanhamento do split, não como ATS. |
| **Visão geral/dashboards** (KPIs, gráfico de pipeline) | `features/overview/components/*` | Captura para o dono de boutique ("ver a receita de splits num lugar só"). Confirmar se a "receita de split" já é exibida; o strategist lista como necessidade do P2. |
| **Escolha de campos e documentos a compartilhar por submissão** | `sides.owner.points.c`, `how.steps.three` | Captura do formulário de submissão. |
| **Convite de equipe, funções, suspensão de acesso** | FAQ `e` | Cartão "Equipe". Transferência de portfólio quando um recrutador sai está citada no strategist (P2). Conferir se está na UI antes de divulgar. |
| **Pedidos de privacidade de candidatos (acesso e exclusão) com prazos** | `privacy.features.requests` | Prova de seriedade em privacidade. Manter, com texto simples. |
| **Três idiomas (fr-CA, en, pt-BR)** | Idiomas do app | Argumento de venda em Québec (ver ponto 7). |
| **Regras da rede, relato de conduta, "network hold"** | N10 (aceito com condições, não lançado) | **Em breve.** Bloco "Rede com regras" depois do lançamento. ⚖️ |
| **Detecção de duplicidade / primeira apresentação / link de confirmação do candidato** | N1 e N9 (aceitos localmente) | **Em breve** até o push hospedado. |
| **Termos da vaga congelados no acordo** (base do fee, garantia, prazo de pagamento) | N2 (aceito localmente) | **Em breve**. Forte contra o medo de "mudaram as regras depois". |
| **Declaração de contratação por ambos os lados e disputas** | N3 (aceito localmente) | **Em breve**. Forte contra o medo de calote e de backdoor. ⚖️ |

### 3.2 Seções novas para a home

- **Preço transparente** (ponto 6). `[DECISÃO]` RD-008/RD-012.
- **Comparação "Splits informais vs Workatent"** (seção 2.1, linha 8). Sem nomear concorrentes. Se o time quiser comparar com Top Echelon ou NPA, só com fontes datadas de cada um; hoje os dados no strategy estão marcados como desatualizados ou não verificados.
- **Para quem é** com 3 personas (ponto 7).
- **"Em breve"** com roadmap público curto: duplicidade e confirmação do candidato, termos congelados, disputas, regras da rede, conectores de ATS (Bullhorn etc. como "planejado" apenas se o PM aprovar divulgar). Rotular sempre "Coming soon".
- **Segurança e privacidade** (uma seção na home, uma página completa). Pontos reais: organizações isoladas (RLS), autorização documentada, trilha de auditoria, anonimização até a submissão. Sem "hosted in Canada" até N8, sem "Lei 25 compliant" até N7.
- **História do fundador / "Por que o Workatent existe"** `[TODO: fonte: texto do fundador]`. Nome, experiência real no recrutamento, a história de um split que deu errado, se for verdadeira. Em rede de confiança, é a seção que mais compensa a falta de logos.
- **Depoimentos e estudos de caso**: não existem hoje. Placeholders para coletar, nada inventado:
  - Pergunta 1: "Qual era seu processo de split antes e quanto tempo você perdia?"
  - Pergunta 2: "O que o convenceu a compartilhar um candidato com um parceiro?"
  - Pergunta 3: "Em que ponto o Workatent evitou um problema?"
  - Pedir autorização por escrito para usar nome, foto e agência, e permitir versão anônima ("Recrutadora independente, Montréal"). Colocar `[TODO: depoimento]` no design e esconder o bloco enquanto estiver vazio.
  - Estudo de caso: primeira colocação real, com valores, apenas com consentimento de ambas as agências (a estratégia já prevê "success stories anonimizadas com consentimento").
- **Contadores reais da rede** (organizações fundadoras, vagas abertas aos parceiros, colocações). Só quando houver número e fonte; atualizar à mão ou por consulta ao banco, nunca fixo no código `[TODO: fonte]`.
- **Integrações/conectores**: faixa com os provedores do `catalog.ts` (ver 3.1).
- **Grupo fundador** com critérios de elegibilidade, oferta (após RD-008) e prazo realista de aprovação.

### 3.3 FAQ: perguntas a adicionar (hoje: 5)

Respostas dependem do que estiver no ar e de decisões pendentes. Fraseados abaixo são ponto de partida.

1. **Quanto custa?** (RD-008/012) `No subscription. Workatent keeps 10% of the placement fee, and only when the placement pays out.` Ajustar à decisão final e à taxa do grupo fundador.
2. **E se meu parceiro não me pagar?** Explicar o fluxo: registro de cada etapa, prazo de repasse, disputa, regras da rede. Sem "garantimos o pagamento". ⚖️
3. **O que impede um parceiro de contratar meu candidato por fora?** Resposta honesta: registro de quem apresentou, quando e com qual autorização; caminho de disputa; regras da rede. **Sem "proteção garantida".** ⚖️
4. **O que o candidato vê e como ele concorda?** Descrever o link de confirmação (N9). Informar que pode recusar. Confirmar o texto com o PM.
5. **O Workatent é uma agência de recrutamento? Preciso de licença?** ⚖️ RD-010 aberto. **Não responder agora**; reservar espaço e esperar o parecer jurídico. Evitar linguagem que sugira que o Workatent "encontra candidatos para você".
6. **Quem pode entrar na rede?** (N5) Descrever a aprovação, com prazo real, só quando a curadoria existir.
7. **Meus candidatos e meus clientes ficam confidenciais?** Candidatos: anonimizados até a submissão. Cliente: o nome da vaga é interno (confirmar N3).
8. **Preciso trocar de ATS?** Não. Listar conectores reais. Dizer que não é um ATS.
9. **Funciona em Québec e em francês?** Sim, a interface é em fr-CA. Dados e residência ⚖️: aguardar N7/N8.
10. **Posso cancelar e levar meus dados?** Verificar com o backend se existe exportação e exclusão; só prometer o que existir. Pedidos de privacidade com prazos já existem (`privacy.features.requests`).
11. **Qual a diferença para grupos de LinkedIn/WhatsApp?** Resposta curta, ligando à tabela comparativa.

### 3.4 Iscas digitais (lead magnets) e conteúdo

Recrutadores estão no LinkedIn e em grupos de WhatsApp; conteúdo útil é o caminho de baixo custo. Todos exigem revisão jurídica quando falam de contrato ⚖️, e nenhum deve conter estatísticas sem fonte.

1. **"Checklist de split de fee: 12 pontos antes de aceitar um parceiro"** (PDF de 1 página, captura de e-mail). Cobre ownership, duplicidade, prazo de pagamento, garantia, base do fee.
2. **Calculadora de split** (ferramenta interativa): fee %, salário, split 45/45/10 ou 50/50, moeda (C$, US$, R$). Gera tráfego de busca e mostra a conta do ponto 6. Como é um cálculo, não precisa de dados de terceiros.
3. **Modelo de acordo de colaboração de uma página** ⚖️ (só com revisão de advogado; isso é conteúdo jurídico).
4. **Guia: "Como funciona um split placement no Canadá"** com fees típicos, garantias e prazos. Os números do strategy têm marca "[Source]" e "[Estimate]"; só publicar os com fonte atual `[TODO: fonte]`.
5. **Série de e-mails** de 4 a 5 mensagens para quem baixou a isca: (a) o checklist, (b) como evitar backdoor, (c) como ler um match, (d) conta do split, (e) convite para o grupo fundador. Preparar em `docs/content/marketing/`; o envio é decisão do usuário.
6. **Webinar ou demo curta de 15 minutos** para fundadores de boutiques (P2), com agenda aberta.
7. **Lista de espera / pré-cadastro** se o convite ao grupo fundador for por ondas.
8. **Programa de indicação para membros fundadores** ("convide um parceiro com quem você já faz split"), alinhado a X3 do roadmap (círculos privados e convite). Só quando X3 existir.

### 3.5 Outras recomendações

- **Medição:** definir evento por CTA, por seção rolada e por idioma; sem isso não há como saber o que melhora a conversão. Registrar o tempo até o primeiro match como métrica de ativação do funil, não de landing.
- **Teste A/B:** headline (A vs B do ponto 2), rótulo do CTA (`Join the network` vs `Apply for founding membership`), com e sem linha de preço. Preparar variantes de e-mail e de assunto em `docs/content/marketing/` se houver campanha.
- **Imagens:** substituir banco de imagens por capturas de tela reais e, se houver, fotos de recrutadores reais do grupo fundador (com autorização). Escrever `alt` descrevendo o que a captura mostra.
- **Acessibilidade:** conferir `prefers-reduced-motion`, contraste dos cartões `tile-*` com texto sobre fundo pastel, e o marquee sem pausa.
- **Localização:** fr-CA deve ser tratado como mercado principal do piloto (Québec). Revisão por falante nativo de fr-CA é recomendável antes do lançamento; esta revisão olhou só o inglês e conferiu o início do pt.
- **Coerência com o produto no dia do lançamento:** a landing só deve afirmar o que estiver no ambiente hospedado. Lista de verificação sugerida: antes de publicar, o PM confirma cada frase da seção 5 (duplicidade, confirmação do candidato, disputa, regras da rede, curadoria).

---

## 4. Dependências e decisões pendentes

| Item | Quem decide | Bloqueia |
|---|---|---|
| RD-008 preço (10% lista, 5% fundador) | Usuário | Linha de preço, exemplo de split, oferta do grupo fundador, FAQ de preço |
| RD-012 "Free to start" | Usuário | Linha do hero (trocar ou remover) |
| RD-009 cobrança da taxa da plataforma ⚖️ | Usuário + advogado | Explicação de quem paga o Workatent |
| RD-010 licenciamento ⚖️ | Usuário + advogado | FAQ "preciso de licença?", palavras como "encontramos candidatos" |
| N5 curadoria de membros | Backend/frontend | CTA "Apply", "membros verificados", "trusted" |
| N7 jurídico e Lei 25 ⚖️ | Advogado | Remover o aviso de rascunho do rodapé; Termos e Privacidade; menções a Lei 25 e residência |
| N8 região hospedada | Ops | Qualquer "hosted in Canada" |
| N10 regras da rede ⚖️ | Fundador + advogado | Página `/network-rules`, bloco "rede com regras" |
| Push hospedado de N1, N2, N3, N9, N10 | Usuário | Qualquer afirmação sobre duplicidade, confirmação do candidato, termos congelados, disputa de contratação |

## 5. Plano de ação sugerido

1. **Agora (sem dependências):** corrigir `sides.eyebrow`, `sides.jobOwner.title`, jargão (ponto 10), rótulos "Exemplo ilustrativo", faixa de nichos, descrição da home ≤ 155 caracteres, `hero.primary` sem "workspace" (RD-011 já decidido). Isso é a tarefa N6a do roadmap.
2. **Depois das decisões RD-008/RD-012:** bloco de preço, linha do hero, FAQ de preço.
3. **Reestruturar a home** com os blocos 3 a 9 e 12 (já existem no JSON, falta renderizar e reescrever).
4. **Em paralelo:** coletar material de prova (bio do fundador, primeiras 5 conversas gravadas com orgs do grupo fundador, capturas reais do produto).
5. **Antes do convite ao grupo fundador:** rodapé jurídico limpo, `/pricing`, `/founding-members`, CTA "Apply".
6. **Pós-lançamento:** isca digital + calculadora, conteúdo de SEO, depoimentos e primeiro estudo de caso (com consentimento).

## 6. Observações sobre fr e pt

Revisão do inglês. Conferi o início do pt: o hero em pt mantém "workspace" ("Criar seu workspace") e "Comece grátis", ou seja, acompanha os mesmos problemas do en. A decisão RD-011 pede que o CTA perca o substantivo em todos os idiomas. O título `line2` em pt ("As vagas deles.") e `line3` ("Uma vitória dividida.") funcionam, mas "vitória dividida" pode soar como "vitória pela metade" em pt-BR; sugiro "Uma vitória compartilhada." Revisar fr-CA com falante nativo antes de qualquer campanha em Québec; o Montréal é o mercado do piloto.
