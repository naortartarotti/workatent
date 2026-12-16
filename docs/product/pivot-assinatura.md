# Pivot: assinatura no lugar de comissão

Status: **proposta, aguardando decisões do fundador** · Data: 2026-12-15
Substitui, quando aprovado: o split 45/45/10, o cartão de termos (N2), a cobrança da taxa da plataforma (RD-008, RD-009) e a decisão "só taxa de sucesso, sem assinatura" em `docs/strategy/decisions.md`.

## A mudança em uma frase

A Workatent deixa de ser parte do dinheiro. Ela vira a ferramenta onde agências casam candidatos com vagas (próprias e de parceiros), indicam com segurança e sabem com quem estão lidando. Quem posta a vaga diz quanto paga pela indicação. Pagamento e negociação acontecem fora da plataforma. A receita vem de uma assinatura.

**Efeito colateral bom:** boa parte do que travava o lançamento perde o sentido. Isso inclui a cobrança da taxa da plataforma, a verificação de pagamentos pelo admin, o registro de comissões, as disputas de taxa, o acordo presumido e o modo de liquidação. O produto fica bem menor e mais fácil de explicar.

---

## Fase 1. Novo modelo de remuneração (L)

### 1.1 A vaga mostra só o valor oferecido
- O cartão de termos é substituído por um bloco **"Valor pago pela indicação"**:
  - **valor fixo** e **moeda** (CAD, USD, EUR, GBP, BRL), obrigatórios para abrir a vaga a parceiros;
  - **condições** em texto livre, opcional, até 500 caracteres. Exemplo: "pago 30 dias após o início, se o candidato passar dos 90 dias".
- Saem do formulário: base de cálculo (% do salário), taxa, mínimo, tipo de busca, garantia, prazo de pagamento, janela de proteção, atestado de cliente direto e o split exibido.
- **Valor congelado no envio:** ao indicar, o recrutador vê o valor e as condições, e a indicação guarda os dois. Se quem postou mudar o valor depois, as indicações já enviadas mantêm o valor antigo, e os parceiros com indicações abertas são avisados. Isso reaproveita a ideia do N2, que é boa, sem a complexidade das versões numeradas.
- Na tela de Matches, a ordenação "ganhos" passa a ordenar por **valor oferecido**.

### 1.2 Remover a comissão da plataforma
- **Tirar do app:**
  - a página Comissões e o item do menu;
  - o bloco "ganho" da visão geral;
  - a divisão (split) nos cards de indicação e na pipeline;
  - os formulários de nota fiscal, pagamento e repasse;
  - no admin: regras de comissão, fila de verificação de comprovantes, emendas de termos e as filas de taxa pendente.
- **Remover o acordo de colaboração** (`pending_source` → `confirm_agreement`). Hoje ele trava a passagem para entrevista. O aceite passa a ser implícito: quem indica concorda com o valor congelado ao enviar, e quem aceita a indicação concorda em pagar esse valor se contratar.
- **Contratação:**
  - quem postou a vaga marca **"Contratado"** com a data de início;
  - quem indicou pode **"Informar contratação"**, caso o outro lado não marque. Fica como sinal para a reputação, sem disputa no admin.
  - Saem: o placement com status financeiro, as notas fiscais, os comprovantes, o ledger, a taxa pendente, o acordo presumido e o relatório de contratação com prazos, evidências e fila do admin (N3).
- **Banco:** primeiro as funções e as telas deixam de usar essas tabelas. As tabelas só são apagadas numa migração posterior, depois de confirmar que produção não tem dados de verdade nelas (hoje só há dados de teste).

### 1.3 O que fica
- **Proteção contra duplicidade (N1):** o "quem apresentou primeiro" continua essencial, e até mais importante, porque é o que decide quem recebe fora da plataforma. A janela de proteção passa a ser **uma regra fixa da plataforma** (por exemplo 6 meses), e não mais um campo da vaga.
- A autorização do candidato pelo checkbox, a confirmação por e-mail do candidato, as mensagens na indicação e os anexos.

### 1.4 Regras da rede, textos e landing
- Reescrever as Regras da Rede: tirar as seções de taxa, liquidação e arbitragem de comissão e incluir "pagamento é entre as partes; a Workatent não intermedeia nem garante".
- Na landing, sair "split sem risco", "45/45/10", a calculadora de split e a página de comissões, e entrar "Encontre o candidato certo na sua base e na dos parceiros", avaliações e preço da assinatura.
- Atualizar `docs/strategy/decisions.md`, `docs/product/roadmap.md` e `docs/product-flows.md`.

---

## Fase 2. Matches com as próprias vagas (M)

### 2.1 Matching interno
- O matching passa a cruzar os candidatos da agência com **todas as vagas ativas da própria agência**, mesmo as não abertas a parceiros, além das vagas de parceiros que já cruzava.
- **Banco:** sai a restrição `candidate_org_id <> job_org_id` em `matches`. O gatilho da vaga para de expirar matches internos quando a vaga não está aberta a parceiros, e expira os externos.
- **Worker:** `recomputeForCandidate` e `recomputeForJob` passam a incluir a própria organização. Vagas da própria agência entram mesmo sem estarem abertas a parceiros, e uma vaga fechada a parceiros só gera matches internos.
- **Privacidade:** nada muda para os parceiros. Um match interno nunca aparece para outra organização.

### 2.2 Filtro na tela de Matches
- Filtro no topo, com o escopo guardado na URL (`?scope=`):
  - **Todas as vagas** (padrão)
  - **Vagas de parceiros**
  - **Minhas vagas**: os candidatos da agência × as vagas da agência
- No match interno, o card mostra o candidato completo, sem anonimização e sem valor oferecido. A ação principal é **"Adicionar à minha pipeline"**, e não "Indicar".
- **Pipeline interna:** hoje a pipeline só existe para indicações entre agências. Proposta para a v1: um "shortlist" por vaga (salvo, contatado, entrevistando, contratado, descartado) usando as mesmas colunas da pipeline atual, marcado como **interno**. Isso dá à agência motivo para usar a ferramenta mesmo sem parceiros, que é a fraqueza nº 2 da análise anterior.
- Na vaga própria, a contagem anonimizada de matches de parceiros continua, ao lado da lista completa dos candidatos internos que casaram.

---

## Fase 3. Avaliações (M)

### 3.1 Quando avaliar
- **"Closed" ainda não existe como estágio.** Proposta: a avaliação libera quando a indicação chega a um estado final **depois de ter sido aceita**, ou seja, contratado, rejeitado, cancelado ou retirada. Indicações recusadas logo na entrada não liberam avaliação, para evitar notas de quem nunca trabalhou junto.
- Na pipeline, a coluna final passa a se chamar **Closed** e reúne contratado e encerrado, com o pedido "Avalie este parceiro".
- Cada lado avalia **uma vez por indicação**.
- **Contratações:** a nota fica editável por 120 dias, porque o pagamento acontece depois do início. Quem indicou pode atualizar a nota quando receber, ou quando não receber.

### 3.2 O que se avalia
- De 1 a 5 estrelas, obrigatório.
- Marcadores opcionais, diferentes para cada lado:
  - **Quem indicou avalia quem postou:** respondeu rápido · feedback claro · pagou como combinado · pagou com atraso · não pagou.
  - **Quem postou avalia quem indicou:** candidato bem qualificado · candidato estava ciente da vaga · boa comunicação · candidato desistiu sem aviso.
- Comentário opcional de até 500 caracteres. Só a outra parte e o admin veem.

### 3.3 Quem vê e quando
- **Revelação simultânea:** nenhum lado vê a nota do outro antes de enviar a sua, ou antes de 14 dias. Isso evita retaliação.
- **Média por agência**, não por pessoa. Ela só aparece a partir de **3 avaliações**; antes disso, aparece "Novo na rede".
- **Onde aparece:**
  - nos Matches e na vaga do parceiro, para quem vai indicar;
  - na indicação recebida, para quem vai aceitar;
  - na página da agência, com a média, o número de avaliações, a frequência dos marcadores e a taxa de "pagou como combinado".
- **Não teremos ranking público.** A decisão antiga contra leaderboards continua valendo.
- **Admin:** pode ocultar um comentário abusivo depois de uma denúncia, mas nunca alterar uma nota.

### 3.4 Sinais automáticos ao lado das estrelas
- Tempo mediano da primeira resposta a indicações, em dias úteis.
- % de indicações respondidas.
- Número de contratações confirmadas pelos dois lados.

Esses sinais vêm dos dados, não de opinião, e ajudam enquanto há poucas avaliações.

---

## Fase 4. Assinatura (M)

> **Proposta de planos e preços (2026-12-15), aguardando validação do fundador.** Os valores são hipóteses a testar com os membros fundadores antes de irem para a landing.

### 4.1 Princípio: cobrar de quem indica, deixar barato para quem posta vaga
Na rede, **vagas boas são o lado escasso** e candidatos sobram (ver `docs/strategy/market-and-positioning.md`). Por isso, abrir vagas a parceiros e receber indicações fica disponível também no plano Grátis, com limite. O que exige assinatura é **indicar** e **ver detalhes de matches de parceiros**, porque é quem indica que recebe o valor da indicação. Isso substitui a proposta anterior de bloquear "abrir vagas a parceiros" sem assinatura.

### 4.2 Como cobrar
- **Por agência, com usuários incluídos.** Cobrar por usuário desde o primeiro faz a agência hesitar em convidar recrutadores, e cada recrutador a mais traz candidatos e vagas para a rede.
- **Moeda:** CAD no lançamento (Québec e Ontario). USD depois.
- **Ciclo:** mensal ou anual, com **2 meses grátis no anual** (cerca de 17% de desconto).
- **Teste:** 14 dias do plano Agência, **sem cartão**. No fim do teste, a conta cai no Grátis em vez de ser bloqueada.

### 4.3 Planos

| | **Grátis** | **Independente** | **Agência** (recomendado) | **Rede / Enterprise** |
|---|---|---|---|---|
| Preço/mês | C$0 | **C$79** (C$790/ano) | **C$249** (C$2.490/ano) | **a partir de C$599**, contrato anual |
| Usuários | 1 | 1 | 5 incluídos, +C$39 por usuário extra | 15+ |
| Candidatos na base | até 250 | ilimitado | ilimitado | ilimitado |
| Importação de CV com IA | 25/mês | 200/mês | 1.000/mês | sob medida |
| Matching interno (sua base × suas vagas) | sim | sim | sim | sim |
| Abrir vagas a parceiros e receber indicações | até 2 vagas | ilimitado | ilimitado | ilimitado |
| Matches de parceiros | só a contagem anonimizada | detalhes completos | detalhes completos | detalhes completos |
| **Indicar candidatos a parceiros** | não | sim | sim | sim |
| Avaliações e sinais de confiança | ver | ver e avaliar | ver e avaliar | ver e avaliar |
| Pipeline interna / shortlist | básica | sim | sim | sim |
| Favoritos, bloqueio e círculos privados | não | favoritos e bloqueio | completo | completo |
| Papéis e permissões da equipe | não | não | sim | sim |
| Importação em massa e sincronização com ATS | não | CSV | CSV + sincronização de vagas do ATS | ATS bidirecional (Bullhorn etc.) |
| Termo de indicação em PDF e relatórios | não | PDF | PDF + relatórios | + exportação |
| SSO, API, onboarding dedicado | não | não | não | sim |

**Gatilhos de upgrade:**
- **Grátis → pago:** o usuário vê "12 candidatos seus casam com vagas de parceiros", mas só consegue indicar pagando.
- **Independente → Agência:** quando entra o segundo recrutador, ou quando a agência quer círculos privados e sincronizar o ATS.

### 4.4 Por que esses valores
- **Uma colocação paga anos de assinatura.** Numa vaga de C$100k com taxa de 20%, cada lado recebe cerca de C$9–10k. O plano Agência custa cerca de C$3k por ano.
- **Concorrentes:** Top Echelon cobrava cerca de US$130/mês mais 3% por split (preço de 2017). SplitFee teria um plano de £97/mês (não verificado). ATSs como Recruit CRM e Loxo cobram US$85–125 **por usuário**. O Independente fica abaixo de um ATS, e o Agência sai a cerca de C$50 por usuário com 5 incluídos.
- **Limites de IA:** a importação de CV com IA tem custo por chamada, por isso cada plano tem um teto mensal. Créditos extras podem ser vendidos à parte depois.

### 4.5 Membros fundadores
Para as primeiras 30–50 agências: **6 meses grátis do plano Agência e depois 40% de desconto enquanto mantiverem a assinatura**, com o compromisso de abrir pelo menos 3 vagas a parceiros. Isso compra densidade de vagas, que é o que a rede precisa primeiro.

### 4.6 Implementação
- **Planos e limites no banco:** `organizations.plan` (`free`, `independent`, `agency`, `network`) além do `subscription_status`. Os limites (usuários, candidatos, vagas abertas, créditos de IA) são checados no servidor, nunca só na UI.
- **Cobrança:**
  - **Stripe Billing:** Checkout para assinar e Customer Portal para trocar o cartão, mudar de plano, cancelar e baixar recibos. Um webhook atualiza `organizations.plan` e `organizations.subscription_status`.
  - **Stripe Tax** para GST/HST e QST (Québec).
  - A plataforma nunca toca no dinheiro das indicações.
- **Admin:** status de assinatura por agência e possibilidade de conceder meses grátis aos membros fundadores.
- **Tela Configurações › Assinatura:** plano, próxima cobrança, botão do portal.

---

## Outras melhorias propostas (no contexto do novo modelo)

1. **"Recebi o pagamento".** Depois de uma contratação, quem indicou confirma o recebimento com um clique. Isso alimenta a taxa de "pagou como combinado". Como a plataforma não garante mais o pagamento, esse é o sinal de confiança mais valioso.
2. **Bloquear uma agência.** Ela deixa de ver suas vagas e você deixa de ver as dela. É simples e protege quem teve uma experiência ruim.
3. **Parceiros favoritos e círculos privados.** Ao abrir a vaga, escolher "todos", "só favoritos" ou "nota ≥ 4". Isso usa as avaliações para controlar para quem você manda vagas, que é o objetivo do item 3.
4. **Importação em massa da base** (CSV primeiro, ATS depois). Com o matching interno, a base da agência passa a ter valor sozinha, e importar é o primeiro passo de qualquer agência.
5. **Indicar a um parceiro a partir de um match interno.** Se a vaga própria não tem candidato forte, sugerir "abrir a vaga a parceiros", mostrando quantos candidatos de parceiros casariam (contagem anonimizada).
6. **Termo de indicação em PDF.** Ao aceitar uma indicação, gerar um resumo com o valor, as condições, as datas e os dois lados, para as agências guardarem. Não é contrato da plataforma, mas facilita cobrar fora dela.
7. **Notificações por e-mail** de indicação recebida, aceita, encerrada e "avalie o parceiro". Sem e-mail, as avaliações e as respostas não acontecem.
8. **Renomear "Opportunities" para "Matches"** no menu e na URL, já que a tela passa a incluir as vagas próprias.

---

## Ordem sugerida

| Ordem | Fase | Por quê |
|---|---|---|
| 1 | **2. Matching interno + filtro** | Rápida, independente e dá valor imediato a quem usa sozinho |
| 2 | **1. Novo modelo de remuneração** | A maior. Libera a simplificação e define o estágio Closed |
| 3 | **3. Avaliações** | Depende do Closed e do valor congelado da fase 1 |
| 4 | **4. Assinatura** | Pode correr em paralelo à fase 3. Precisa das decisões de preço |
| depois | Melhorias 1, 2, 7 | Mais impacto por esforço |

## Decisões que preciso de você

1. **Valor da indicação:** só valor fixo, ou também permitir "% do salário"? Recomendo só fixo, por ser mais simples e mais claro para comparar vagas.
2. **Avaliação:** liberar só para indicações que chegaram a ser aceitas? E aceitar a revelação simultânea e o mínimo de 3 avaliações para mostrar a média?
3. **Pipeline interna:** fazer o shortlist interno na v1 da fase 2, ou começar só com o filtro e a ação "salvar"?
4. **Assinatura:** proposta completa na fase 4. Falta você validar:
   - preços em CAD: Grátis C$0, Independente C$79, Agência C$249 (5 usuários, +C$39 por extra), Rede a partir de C$599; anual com 2 meses grátis;
   - teste de 14 dias do plano Agência, sem cartão, caindo no Grátis no fim;
   - o Grátis pode abrir **2 vagas** a parceiros (recomendo começar com 2 e medir a liquidez) e não pode indicar;
   - oferta de membro fundador: 6 meses grátis + 40% de desconto contínuo, em troca de abrir 3 vagas.
5. **Janela de proteção da duplicidade:** valor fixo da plataforma. Recomendo 6 meses.
6. **Dados antigos de comissão em produção:** podem ser apagados? Hoje parecem ser só de teste.
