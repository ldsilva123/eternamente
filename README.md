# LV Forever
Node 24. Na raiz do projeto execute
```
npm ci
cp .env.example .env.local
```
Preencha .env.local localmente. As três últimas chaves ficam exclusivamente no servidor. Em produção configure também as variáveis na Vercel com NEXT_PUBLIC_URL=https://lv-forever.com.

## Antes de ligar ao Supabase
Use uma cópia de teste com as tabelas memorials e comments do projeto original. Faça backup e reveja as policies existentes, incluindo permissões de alteração e remoção de fotos. Execute setup.sql uma vez no editor SQL. As regras de leitura existentes mantêm-se. Um novo bucket é público. Um bucket privado mantém-se privado e requer URLs assinados antes de usar a galeria. Confirme o consentimento antes da publicação. Só o proprietário pode adicionar fotos (JPEG, PNG ou WebP até 5 MiB). Atribua owner_id manualmente aos memoriais antigos após verificar a titularidade. O painel /agencias representa uma agência por conta, sem equipas. Para ativar uma conta registada substitua os exemplos
```sql
insert into public.agencies(owner_id,name) values ('UUID_DA_CONTA','Nome da agência');
```
## Stripe
No modo de teste configure /api/stripe/webhook no domínio HTTPS para checkout.session.completed, checkout.session.async_payment_succeeded e customer.subscription.created, updated e deleted (prefixo customer.subscription. nos três). Use o segredo desse endpoint. O histórico fica em stripe_events. Não há atribuição automática de benefícios Premium. As notificações internas atualizam a cada 30 segundos na página Updates. Uma compra sem memorial associado fica apenas no histórico.

## Executar
```
npm run dev
```
Abra http://localhost:3000. Crie um memorial, envie um JPEG, recarregue e confirme a imagem. Teste com outra conta e confirme a recusa de escrita. Valide o pagamento de teste e a notificação do titular antes de publicar.

## Verificação local
```
npm install --no-save @electric-sql/pglite
node tests/check.mjs
npm run build
```
O teste usa PostgreSQL temporário, tabelas simuladas de Storage e transporte Supabase simulado. Não transfere imagens nem efetua pagamentos.
