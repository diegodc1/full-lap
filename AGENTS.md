# AGENTS.md — Full Lap (site)

Guia para agentes de código. Para humanos, veja o `README.md`.

## Visão geral

Site do Full Lap: calendário de campeonatos de automobilismo, páginas de corrida, circuito e categoria, e um painel `/admin`. É um app Angular publicado na Vercel, com funções serverless em `api/` (SEO por rota e proxy do Gemini). O mesmo build vira app Android pelo Capacitor (`android/`).

Os dados vêm da API Spring (`diegodc1/fullap-api`); o app Flutter (`diegodc1/fullap-app`) consome a mesma API. Este repositório é `diegodc1/full-lap`.

## Stack

- Angular 20 (componentes standalone, rotas com `loadComponent`), TypeScript 5.9 (`strict` e `strictTemplates`)
- PrimeNG 20 (preset Aura), Tailwind CSS 4, Bootstrap 5, SCSS, FullCalendar 6
- Testes: Jasmine + Karma (site) e `node:test` (funções em `api/`)
- Capacitor 8 (Android), Angular service worker (`ngsw-config.json`)
- Vercel: `vercel.json` (rewrites, cabeçalhos de segurança e CSP)

## Comandos

```bash
npm ci                                   # instalar (use o package-lock.json)
npm start                                # servidor local em http://localhost:4200
npx ng test --watch=false --browsers=ChromeHeadless          # todos os testes do site
npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/utils/date.utils.spec.ts   # um arquivo
npm run test:api                         # testes das funções em api/ (Node 22+)
node --experimental-strip-types --test api-tests/seo.test.ts # um arquivo das funções
npm run build                            # build de produção em dist/full_lap
npm run check:icons                      # falha se um ícone usado (templates + DYNAMIC_ICONS) faltar no recorte da fonte
```

- `npm test` sozinho abre o Chrome em modo watch; para rodar uma vez use o comando acima.
- Não há linter nem formatador configurado. Siga o `.editorconfig` (2 espaços, aspas simples em `.ts`, UTF-8, linha final). O `npm run build` com `strictTemplates` é a checagem de tipos: rode antes de abrir PR.
- `src/environments/environment.ts` aponta para a API de produção por padrão. Para usar a API local (`http://localhost:8080/api`), troque `production` para `false` só na sua máquina e não commite a troca.

## Estrutura

```
src/
  site-url.mjs        URL pública do site: fonte única (site, environments e api/seo.ts importam daqui)
  environments/       apiUrl e siteUrl
  styles/             _theme.scss (paletas claro/escuro), colors.scss, variables.scss
  app/
    core/auth/        login do admin, guard e interceptor (token só para a API)
    core/services/    tema, SEO, analytics, atualização do app
    features/<página>/  uma pasta por rota (home, race, circuit, calendar, categories...)
    features/admin/   painel /admin (rotas próprias em admin.routes.ts)
    layout/           header, sub-header, footer
    shared/ui/        componentes reutilizáveis; shared/pipes/
    services/         serviços HTTP por recurso (category, event, circuit...)
    models/           interfaces dos dados da API (*.model.ts)
    utils/            funções puras (datas, textos, URLs, circuitos)
api/                  funções da Vercel (seo.ts, gemini.ts), ES modules
api-tests/            testes das funções (*.test.ts)
public/               estáticos (theme-init.js, manifest, ícones)
```

## Convenções de código

- Componentes standalone; arquivos `nome.component.ts|html|scss|spec.ts` na mesma pasta; seletor com prefixo `app-`.
- Em código novo, injete com `inject()` (não pelo construtor) e guarde estado local em `signal`/`computed`.
- Antes de criar um componente, procure em `shared/ui/` e `features/components/` e reutilize.
- Métodos pequenos com nomes claros; comentário só para explicar um porquê que não é óbvio.
- Textos da interface em pt-BR.
- Tema: use os tokens de `src/styles/_theme.scss` (variáveis CSS `--fl-*`), nunca cor fixa. O modo escuro é a classe `fl-dark` no `<html>` (o PrimeNG usa o mesmo seletor). Confira toda tela nos dois temas.
- Responsivo: toda tela precisa funcionar em celular pequeno, celular grande, tablet, paisagem e desktop.
- URL do site: importe `SITE_URL` de `src/site-url.mjs` (ou `environment.siteUrl`); nunca escreva o domínio no código.
- SEO: rotas públicas definem título e descrição pelo `data.seo` da rota ou pelo `SeoService`. O HTML entregue aos robôs vem de `api/seo.ts` pelos rewrites do `vercel.json`: rota pública nova precisa de rewrite e de teste em `api-tests/seo.test.ts`.
- HTTP: o `authInterceptor` (`core/auth/auth.interceptor.ts`) é o único lugar que põe o token e renova a sessão no 401. Mensagens de falha das buscas do admin ficam em `features/admin/models/run-error.ts`; reutilize em vez de repetir o `switch` de status.
- Links e imagens vindos da API passam por `webUrl`/`httpsUrl` (`utils/source.utils.ts`).
- Ícones: a fonte Material Symbols Rounded é um recorte só com os ícones usados (`src/styles/fonts/`). Ao usar um ícone novo, rode `python scripts/subset-icons.py` (precisa de `fonttools` e `brotli`); nome montado em código entra em `DYNAMIC_ICONS` no script.
- Fotos de categoria em `src/assets/categories/` são WebP em 480, 960 e 1600 px (`<nome>-<largura>.webp`), servidas com `srcset` pelo pipe `categoryImageSrcset`. Foto nova: gere as três larguras, nunca o original pesado.
- Domínio externo novo (API, imagem, script) precisa entrar na CSP do `vercel.json`, senão o navegador bloqueia.

## Testes

- Site: `*.spec.ts` ao lado do arquivo testado. Funções em `utils/` têm teste de unidade puro; componentes usam `TestBed`.
- Dados falsos do admin ficam em `features/admin/testing/`; da autenticação em `core/auth/testing/`.
- Funções da Vercel: `api-tests/<nome>.test.ts` com `node:test` e `node:assert/strict`, importando de `../api/<nome>.ts`.
- Toda mudança de comportamento vem com teste. Rode testes do site, `npm run test:api` e `npm run build` antes do PR.

## Segurança

- Nunca commite nem imprima segredos (chaves, tokens, senhas). Cite variáveis de ambiente só pelo nome.
- Variáveis das funções (configuradas na Vercel): `GEMINI_API_KEY`, `GEMINI_PROXY_SECRET`, `SITE_URL`, `SEO_API_URL`.
- O navegador nunca chama o Gemini, nem pelo proxy: `api/gemini.ts` é um proxy servidor-a-servidor usado pela API com o header `X-Proxy-Secret`. Esse segredo nunca vai para o front-end.
- Nunca apague nem sobrescreva dado de produção. O `environment.ts` aponta para a API de produção: cuidado ao testar ações do `/admin` localmente.
- Dado editado pelo admin tem prioridade sobre dado automático; uma importação ou automação não pode sobrescrevê-lo.

## Regras de dados

Só use fontes com licença que permita uso comercial:

- Permitido: Wikidata (CC0) e `sportstimes/f1` (MIT).
- Proibido: Jolpica/Ergast (CC BY-NC-SA, não comercial) , racingcalendar.net (os termos proíbem cópia) e instagram.com (os termos proíbem coleta automatizada).
- Mostre a fonte ao exibir dado de terceiros (componentes `source-credit` e `image-credit`).

## Skills de agente

- As skills ficam em `.agents/skills/<nome>/SKILL.md`, no formato aberto de skills. Há uma cópia em `.claude/skills/` para o Claude Code.
- Antes de trabalhar numa área coberta por uma skill, leia o `SKILL.md` dela e siga as orientações, a menos que este arquivo ou o código já digam outra coisa.
- As skills são instaladas e atualizadas pelo CLI `npx skills`, e o `skills-lock.json` registra a origem e a versão de cada uma. Não edite os arquivos das skills à mão. Ao atualizar uma skill, atualize as duas pastas e mantenha cópias reais, não atalhos.

## Commits e PRs

- Mensagens no formato Conventional Commits, em pt-BR: `tipo(escopo): descrição` (ex.: `feat(corrida): ...`, `fix(admin): ...`, `docs: ...`).
- PR pequeno, descrito em pt-BR, com testes. Todo PR passa por revisão antes do merge.
- Depois do `git add`, confira com `git status --short` que nenhum arquivo novo ficou de fora (`??`).

## Pergunte antes de

- Fazer deploy ou mudar configuração da Vercel.
- Publicar o app Android em loja.
- Mudar ou apagar dado de produção (inclusive pelo `/admin`).
- Adicionar ou atualizar dependência.
- Fazer push, merge ou reescrever histórico do git.
