# MestreXit Stor

**Para publicar, comece por LEIA-PRIMEIRO-VERCEL.txt.** O nome do campo do token na Vercel é `MERCADO_PAGO_ACCESS_TOKEN`. Informe o valor privado somente no ambiente do servidor. A lista de cinco variáveis fica em `.env.example`.

Todos os arquivos estão na raiz do ZIP, inclusive `index.html`, `package.json` e `vercel.json`. Extraia em um local vazio e mantenha os nomes originais. O comando `npm ci` chama `preparar.mjs` para criar as pastas internas do Next.js. O build também executa essa etapa, sem exigir a criação manual de pastas. No site publicado, `/index.html` redireciona para a página inicial da aplicação.

**Para editar**, use os arquivos da raiz. O script copia, por exemplo, `config-products.ts` para `src/config/products.ts` e `config-store.ts` para `src/config/store.ts`. Se estiver com o servidor local aberto, rode `node preparar.mjs` após salvar uma mudança na raiz. Não altere as cópias internas nem as envie ao Git. Para adicionar novos arquivos, inclua a correspondência de nomes em `preparar.mjs`.

Loja em português para licenças digitais de Android e iOS. O cliente escolhe o plano, gera um Pix e acompanha o pedido no mesmo navegador. Quando o servidor confirma o pagamento, o cliente pode solicitar a key pelo WhatsApp. A equipe confere a compra e envia a licença manualmente.

A loja usa Next.js com App Router, TypeScript, React, Tailwind CSS, Framer Motion, Lucide e PostgreSQL. As fontes, a logo e as cinco capas estão no projeto ou nas dependências locais. A loja publicada funciona sem computador ligado. O acesso da equipe à entrega é por comandos locais, sem painel administrativo.

## Atualizar o checkout já publicado

Substitua os arquivos da raiz no mesmo projeto e faça um novo deploy. Preserve as variáveis privadas na Vercel e o banco já usado pela loja. Esta revisão não acrescenta tabelas ou variáveis. Após a atualização, abra a loja pelo domínio de produção e atualize a página.

O cliente pode digitar o e-mail e o CPF e marcar o aceite mesmo se a verificação inicial falhar. **Tentar novamente** consulta a disponibilidade sem apagar os campos e sem enviar os dados do pagador. O navegador só envia esses dados à aplicação quando o cliente confirma em **Gerar Pix**. Durante a criação da cobrança, o formulário é bloqueado para evitar envios duplicados.

| O que aparece | Como conferir |
| --- | --- |
| Cópia local | Use dados fictícios para testar o preenchimento. Para cobrar, acesse o site publicado com o servidor Next.js. |
| Endereço sem servidor de pagamentos | Confirme que o projeto completo foi publicado. Verifique se a rota GET `/api/pedidos` responde em JSON. |
| Configuração de pagamento incompleta | Procure a marca `[Pix]` em [Logs da Vercel](https://vercel.com/docs/logs/runtime). Confira as variáveis do ambiente Production na seção 2. Depois de alterá-las, faça novo deploy. |
| Domínio diferente | Abra a URL exata configurada em `NEXT_PUBLIC_SITE_URL`, inclusive quanto ao uso de www. |
| Banco indisponível | Confira a conexão e os registros de tabelas ausentes ou de permissões no log. Prepare o esquema no banco da loja conforme a seção 2. |
| Autorização recusada pelo Mercado Pago | Confirme a origem do token, a conta e a modalidade Pix. O valor da variável deve conter apenas o Access Token. |

A verificação inicial confere a presença e o formato das configurações, o domínio e o acesso às tabelas, sem gerar cobrança. A autorização do token pelo Mercado Pago e o recebimento de notificações dependem da integração ativa. Nunca compartilhe valores de variáveis, comprovantes de clientes ou dados pessoais para obter suporte técnico.

## Produtos por plataforma

A opção **Todos** exibe duas seções. Android reúne Proxy Remote Android, Proxy Menu Android e APK MOD RAGE Edição FFH4X. iOS reúne iOS Externo e Remote iOS. Use os filtros para ver uma plataforma por vez. A busca oculta seções sem resultados. A ordenação por preço vale dentro de cada plataforma.

Nas páginas de detalhes, as recomendações e o link de retorno seguem a plataforma do produto. Os atalhos `/#produtos-android` e `/#produtos-ios` levam direto às respectivas seções do site publicado. Para incluir outros produtos, preencha os campos `platform` e `category` com o mesmo valor em `config-products.ts`.

## Antes de vender

- **Esta atualização precisa ser publicada.** Confira o banco, o domínio e o Mercado Pago. A vitrine e o carrinho funcionam sem credenciais. O botão de gerar Pix permanece desabilitado quando faltam variáveis.
- **Confira a central externa.** O endereço [Downloads / Status](https://geradorproxy.online/downloads-produtos/) retornou HTTP 403 no ambiente de teste. O endereço fornecido foi preservado nos botões, que abrem uma nova aba. Confirme o acesso pelos aparelhos dos clientes antes de anunciar a loja.
- **Revise a terceira capa.** A imagem fornecida para **iOS Externo** diz “HS iOS Injetor”. O produto e o preço são os do catálogo enviado. A arte não gerou outro produto.
- Confirme os direitos de distribuição, o uso das imagens e a aceitação desses produtos pelo meio de pagamento, pela hospedagem e pelas plataformas envolvidas. A loja é independente e não possui vínculo oficial com a Garena. Alterações não autorizadas podem levar a penalidades ou suspensão da conta do jogo.
- Revise os textos em `ui-PolicyScreen.tsx`. Complete a identificação do vendedor, contato, regras e prazos efetivos de atendimento e reembolso, início da validade das chaves, retenção de dados e os demais termos aplicáveis ao seu negócio. Os textos iniciais descrevem o fluxo implementado. Não há garantia de ausência de banimento ou de prazo de entrega.
- Confira o atendimento pelo número **(64) 99916-0771** e a disponibilidade real das licenças. O sistema não mantém estoque de keys.

## Termos, privacidade e reembolso

A regra comercial está em `config-store.ts`, no campo `refundRule`. Ela aparece nas perguntas frequentes, nos termos e na política de reembolso. A loja oferece reembolso por falha do site que afete a compra, além das hipóteses legais. O checkout inclui links para os três textos de `ui-PolicyScreen.tsx`. Abrir o atendimento não executa um estorno. A equipe atende os pedidos e a página reflete o status confirmado pelo Mercado Pago.

Antes de vender, confira os dados do fornecedor, os canais de atendimento e cancelamento e os prazos de guarda de dados da sua operação. A política comercial deve preservar os direitos legais do consumidor. Consulte o [Código de Defesa do Consumidor, arts. 20, 35, 49 e 51](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm), o [Decreto 7.962/2013, arts. 2º a 5º](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm) e a [LGPD, arts. 9º e 18](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

## Abrir o site pelo arquivo index.html

Na raiz do ZIP, abra **index.html** no Chrome, Safari ou outro navegador atualizado. No Android, extraia o ZIP antes e selecione o navegador ao abrir o arquivo. O HTML inclui a logo, as cinco capas, as fontes, os estilos e o código da vitrine. É possível copiar apenas esse arquivo. A busca, os filtros, os 21 planos, os detalhes e o carrinho funcionam sem instalação. O carrinho se mantém entre visitas quando o navegador permite armazenamento local.

Os links para WhatsApp e Downloads / Status dependem de internet. Abrir o arquivo diretamente não gera cobranças nem confirma pagamentos. Para vender com Pix automático, configure e publique o projeto completo conforme as seções seguintes. Na Vercel, use a pasta do projeto com `package.json` e a opção Next.js. Não defina a raiz do código-fonte como pasta pública de hospedagem estática.

Para atualizar o HTML depois de mudar preços, textos ou imagens, execute `npm ci` e `npm run html` na raiz. Este comando recompila a loja e recria `index.html`. Nenhum segredo deve ser incluído no HTML.

## 1. Rodar a versão com servidor no computador

Extraia o ZIP e abra o terminal na pasta que contém `package.json`. Use Node.js 24 e npm. O mínimo definido no projeto é Node.js 22.14.

```sh
npm ci
npm run dev
```

Acesse [localhost na porta 3000](http://localhost:3000). Para simular a execução de produção depois de encerrar o servidor de desenvolvimento, use `npm run build` e depois `npm start`.

## 2. Preparar o banco e as variáveis

Crie um PostgreSQL persistente em uma região próxima da aplicação. Uma opção inicial é avaliar o [plano gratuito do Neon](https://neon.com/docs/introduction/plans) conforme a cota e os termos atuais. Para a aplicação na Vercel, prefira uma conexão com [pool de conexões](https://neon.com/docs/connect/connection-pooling). Mantenha as opções TLS indicadas pelo provedor.

Copie `.env.example` para `.env.local` na raiz. Preencha apenas no ambiente privado. Não envie esse arquivo para o Git, para clientes ou pelo WhatsApp.

| Variável | Como preencher |
| --- | --- |
| `DATABASE_URL` | String de conexão PostgreSQL do ambiente escolhido. |
| `NEXT_PUBLIC_SITE_URL` | Origem exata da loja, por exemplo `https://loja.exemplo.com`. Não inclua caminho ou parâmetros. Para desenvolvimento local, use `http://localhost:3000`. |
| `MERCADO_PAGO_ACCESS_TOKEN` | Access Token privado da aplicação de Checkout Transparente via API Payments. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Chave secreta de assinatura fornecida na configuração de Webhooks dessa aplicação. |
| `MERCADO_PAGO_COLLECTOR_ID` | ID numérico do usuário recebedor no Mercado Pago. Essa variável adicional permite conferir o campo `collector_id` de forma independente. O ID da aplicação é outro identificador. |

Use apenas o domínio escolhido, inclusive no retorno do aplicativo bancário. Redirecione endereços alternativos para o domínio principal. O checkout verifica a origem e usa um cookie privado vinculado ao domínio. A única variável pública é a URL.

Para iniciar pelo celular, abra o editor SQL do provedor, selecione o banco novo da loja e execute o arquivo inteiro `INICIAR-BANCO.sql`. Ele cria o esquema inicial e registra a migração. O arquivo `001_store.sql` é usado internamente pelo comando de migração.

Se preferir o terminal, com `DATABASE_URL` definida, execute uma vez por ambiente e novamente se houver migrações novas.

```sh
npm run migrate
```

O comando aplica os arquivos numerados de `migrations/` em transação e registra cada versão em `store_migrations`. O arquivo `001_store.sql` contém o esquema inicial. São criadas as tabelas `orders`, `payment_events` e `request_windows`. Os itens e preços de cada compra ficam no campo JSONB `orders.items`. Se o provedor exigir uma conexão direta para alterações de estrutura, use essa URL apenas ao migrar. Em produção, restrinja as permissões do usuário da aplicação e configure cópias de segurança.

## 3. Configurar Pix e notificações

1. No [painel do Mercado Pago](https://www.mercadopago.com.br/developers/panel/app), escolha a aplicação e a conta vendedora correspondentes. Verifique se a conta tem Pix habilitado e uma chave cadastrada. Esta implementação usa **Checkout Transparente via API Payments**, com `POST /v1/payments` e `GET /v1/payments/{id}`. Confirme que a modalidade está disponível para sua aplicação.
2. Em **Webhooks**, configure para o ambiente desejado o endereço HTTPS público `https://SEU-DOMINIO/api/webhooks/mercadopago`. Selecione o evento **Pagamentos** do tópico `payment`. Evite redirecionamentos e páginas de autenticação nessa rota.
3. Copie a chave secreta do webhook para a variável correspondente. Separe ambientes de desenvolvimento, homologação e produção. Nunca coloque as credenciais privadas em variáveis com prefixo `NEXT_PUBLIC_`.
4. Verifique os registros de notificações da aplicação após um teste autorizado. A rota exige o parâmetro `data.id`, os cabeçalhos `x-signature` e `x-request-id`, uma assinatura válida e um horário dentro de cinco minutos. Notificações artificiais sem um pagamento consultável não comprovam a integração.

O servidor recalcula o preço em centavos e registra a compra antes de pedir o Pix. O identificador interno do pedido é a chave de idempotência. Se a rede falhar, tente novamente na mesma aba com os mesmos dados. Uma reserva curta impede emissões simultâneas. O CPF é encaminhado ao Mercado Pago e não é armazenado na tabela de pedidos. O e-mail fica associado ao pedido.

O valor, a moeda BRL, o método Pix, a referência, os IDs do pagamento e da conta, o ambiente, a aprovação, o valor pago e eventuais reembolsos são conferidos no servidor. Uma divergência pode suspender a retirada até uma consulta válida. Estornos e reembolsos, inclusive parciais, impedem nova liberação. O histórico preserva uma entrega já concluída. Notificações repetidas são consolidadas em transação.

O prazo exibido vem de `date_of_expiration`. O navegador consulta o pedido automaticamente enquanto a página está visível e ao voltar do banco. **Verificar pagamento** apenas consulta o pedido. Consultas próximas podem aproveitar a última resposta por cinco segundos. O comprador pode retornar a **Meu pedido** no mesmo navegador, com os cookies preservados. A referência pública sozinha não dá acesso ao pedido. O cookie de acesso tem validade de 60 dias. A vitrine guarda o carrinho e a referência mais recente no navegador.

## 4. Testar e publicar na Vercel

1. Envie o conteúdo extraído para um repositório privado, preservando `package-lock.json`, `.env.example` e `.gitignore`. Importe o repositório na Vercel. Selecione Next.js, a raiz que contém `package.json` e Node.js 24. Mantenha o diretório de saída padrão.
2. Verifique o [plano de hospedagem](https://vercel.com/pricing). A Vercel reserva o Hobby ao uso pessoal não comercial. Para vendas, escolha um plano que permita uso comercial. O funcionamento da loja não inclui o custo da hospedagem nem as tarifas do meio de pagamento.
3. Cadastre as cinco [variáveis do projeto](https://vercel.com/docs/environment-variables/managing-environment-variables). Use bancos, URLs e credenciais separados para Preview e Production. Execute a migração no banco correspondente. Gere uma nova implantação ao alterar uma variável. A URL também é usada na geração de sitemap, robots e Open Graph durante o build.
4. Antes de vender, use um ambiente separado, o [roteiro oficial de testes](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/integration-test/make-test-purchase) e as opções de Pix que estiverem habilitadas para sua conta. Confira o QR, a cópia do código, a expiração, o retorno ao navegador e os webhooks. Cobranças com `live_mode=false` não liberam licença. O ambiente Production da Vercel rejeita credenciais com prefixo de teste.
5. Para validar dinheiro real, faça apenas uma operação autorizada, com a conta e o valor conferidos. Compare o pagamento na conta recebedora com o registro da loja. Confirme a transição para aprovação e confira a mensagem antes de enviar. Até essa conferência, trate o Pix de produção como pendente de validação.

Documentação oficial usada na integração — [Pix](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/integration-configuration/integrate-pix), [consulta do pagamento](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api-payments/get-payment/get) e [Webhooks](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/additional-content/your-integrations/notifications/webhooks).

## 5. Entregar as licenças sem duplicidade

Use um computador autorizado com as dependências de desenvolvimento instaladas e as variáveis do mesmo ambiente do pedido. Os comandos abaixo não enviam mensagens nem geram keys. Substitua `MX-XXXXXXXXXXXX` pela referência recebida, sem o sinal `#`, e `atendimento01` pelo identificador individual do atendente.

**Consulte a compra e o histórico.**

```sh
npm run entrega -- consultar MX-XXXXXXXXXXXX
```

Confira a compra no Mercado Pago, os valores, itens, data, status, conta e histórico. Confirme a identidade do comprador por um canal vinculado à compra se houver dúvida. Uma captura de tela, mensagem ou número público não prova a titularidade. Só prossiga em uma compra real aprovada, sem divergência ou estorno e com entrega `waiting`.

**Reserve o pedido antes de separar as keys.**

```sh
npm run entrega -- reservar MX-XXXXXXXXXXXX atendimento01
```

O comando consulta o Mercado Pago e faz uma atualização condicional no banco. Só um atendente consegue realizar a reserva. Se não houver confirmação da reserva, pare e confira a situação. Separe uma key para cada unidade e confira plataforma e duração. Envie manualmente pelo WhatsApp do atendimento.

**Registre a conclusão somente depois do envio de todas as licenças.**

```sh
npm run entrega -- confirmar MX-XXXXXXXXXXXX atendimento01
```

O comando exige o mesmo responsável e outra consulta ao pagamento. Registra `sent` e a data de entrega. A reserva não vence automaticamente. Se houver interrupção, consulte o histórico e a conversa antes de prosseguir. Em caso de falha após o envio, reconcilie o registro com o responsável. Não reenvie por causa de uma falha de registro. O identificador do atendente é uma referência operacional. O acesso ao banco e ao token deve ficar restrito à equipe autorizada.

## 6. Editar a loja

- **Preços e disponibilidade** ficam em `config-products.ts`. A função `plan(24, 899)` representa 24 horas por R$ 8,99. A função `fullPlans()` é compartilhada por Proxy Remote Android e APK MOD RAGE. Para mudar só um, dê a ele uma lista própria. O cálculo do melhor custo considera o preço por hora. Use `available: false` para suspender a venda.
- **Produtos** seguem o mesmo formato do catálogo. Preserve identificadores únicos. Ao alterar o catálogo, atualize também os testes de conferência. Pedidos gravados conservam os preços e as durações originais.
- **Marca, cores, WhatsApp, downloads e rodapé** ficam em `config-store.ts`. Altere `phone` com país, DDD e telefone, somente dígitos. Redes sociais vazias permanecem ocultas. Os textos da mensagem são montados em `lib-shop.ts`. A conversa só abre por iniciativa do cliente.
- **Imagens** ficam na raiz do projeto. A marca usa `logo.png` e cada capa usa o ID do produto seguido de `.png`. A logo recebida continha dados WebP e foi convertida para PNG sem recorte. As cinco capas foram baixadas nos arquivos originais de 800 × 800. Para trocar uma arte, substitua o arquivo ou atualize o caminho correspondente. O favicon fica em `app-icon.svg`.
- Refaça o build e a implantação depois das alterações.

## 7. Testes

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

O primeiro comando verifica TypeScript, lint, testes unitários e compilação de produção. Os testes de navegador usam a porta local 3410 e executam o servidor compilado sem credenciais. Se já houver Chromium disponível, `CHROMIUM_PATH` pode indicar o executável para os testes.

| Conferência feita na entrega | Resultado |
| --- | --- |
| Instalação, TypeScript, lint e build sem credenciais | Concluídos |
| 10 testes de lógica | Catálogo, preços, quantidades, custo proporcional, mensagens, assinatura e estados de pagamento aprovados |
| 13 testes no Chromium | Aprovados nas larguras de 360, 390, 412, 768, 1024 e 1440 px, incluindo seções e recomendações por plataforma, filtros, pesquisa, ordenação, carrinho persistente, imagens, rotas, políticas, formulário editável com Pix indisponível e nova verificação sem perda dos dados |
| HTML local | Formulário, máscara de CPF, políticas e ausência de cobrança conferidos nas larguras de 320, 360, 412 e 1280 px |
| PostgreSQL local temporário | Diagnóstico de tabelas ausentes e migração aplicada duas vezes sem duplicar tabelas |
| Integração local com respostas simuladas do Mercado Pago | Emissão, tentativa repetida, pedido privado, QR, valor divergente, webhook inválido, três notificações simultâneas, aprovação, cópia, reembolso e controle de entrega conferidos |
| Comunicação externa | Clique de retirada interceptado durante o teste. Nenhuma mensagem foi enviada. A central externa respondeu HTTP 403 no ambiente usado |

As medidas foram simuladas em navegador Chromium. Não houve teste em aparelhos físicos, Safari, conta real do Mercado Pago ou infraestrutura da Vercel. Os testes automatizados incluídos cobrem a lógica e o navegador. A verificação adicional do PostgreSQL com o provedor simulado usou um ambiente isolado de desenvolvimento. O ZIP não contém simulador de cobrança, banco local, senhas ou dados reais de compradores.
