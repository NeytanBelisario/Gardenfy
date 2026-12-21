<p align="center"><img src="assets/brand/gardenfy-logo.png" alt="Logo do Gardenfy" width="220"></p>

# 🌱 Gardenfy

Um pouco de verde, todos os dias. Organize seus jardins, conheça suas plantas e acompanhe cada rega e adubação.

[![Android](https://img.shields.io/badge/Android-1.0.0-183D25)](https://github.com/NeytanBelisario/Gardenfy/releases/tag/v1.0.0)
[![Checks](https://github.com/NeytanBelisario/Gardenfy/actions/workflows/checks.yml/badge.svg?branch=develop)](https://github.com/NeytanBelisario/Gardenfy/actions/workflows/checks.yml)

**[Baixar APK](https://github.com/NeytanBelisario/Gardenfy/releases/download/v1.0.0/Gardenfy-1.0.0-android.apk)** · [Notas da versão](docs/releases/1.0.0.md)

Para Android 7 ou superior. O APK funciona sem Expo Go ou servidor de desenvolvimento. Quem instalou a beta precisa desinstalá-la antes: a 1.0.0 é um app novo, com assinatura própria.

## O aplicativo

| Seus jardins | Seu jardim | Identificação por foto |
| :---: | :---: | :---: |
| <img src="docs/images/jardins.png" alt="Início do Gardenfy com resumo e lista de jardins" width="220"> | <img src="docs/images/jardim.png" alt="Jardim com ações para adicionar plantas e acompanhar cuidados" width="220"> | <img src="docs/images/identificacao.png" alt="Sugestões de espécies com confirmação antes de salvar a planta" width="220"> |

Capturas reais da validação no Android, com nomes de teste. [Sobre as imagens](docs/images/README.md).

## O que você pode fazer

- Criar e organizar jardins e plantas, com edição e exclusão.
- Adicionar plantas pelo catálogo ou identificar uma foto com Pl@ntNet, confirmando a espécie antes de salvar.
- Consultar orientações de luz, rega e substrato nas espécies com ficha disponível.
- Registrar regas e adubações e consultar ou corrigir o histórico.
- Usar jardins, catálogo e cuidados offline, com os dados salvos no aparelho.

A conta é opcional nos ambientes com Supabase Auth configurado. Os jardins ainda ficam no aparelho. Identificar fotos exige internet; imagens remotas do catálogo podem não carregar offline. As orientações são informações da espécie: a foto não mede saúde, água ou luz. **Realidade aumentada: em breve.**

## Testar e contribuir

Instale o APK e experimente criar um jardim, adicionar uma planta e registrar um cuidado. Feche e reabra o app para conferir seu histórico. Se encontrar um problema, [abra uma issue](https://github.com/NeytanBelisario/Gardenfy/issues/new) com os passos, modelo do celular e versão do Android. Evite incluir fotos ou informações pessoais. [Validações e limites](docs/TESTING.md).

## Desenvolver

Expo 55 · React Native 0.83 · TypeScript · Supabase / Pl@ntNet

Use Node `22.22.2` e npm `10.9.7`:

```bash
git switch develop
npm ci
cp .env.example .env
npm start
```

Jardins e cuidados funcionam sem configurar o serviço de fotos. Para identificação, siga o [setup Pl@ntNet](docs/ANALYSIS.md#configurar-plantnet); chaves privadas ficam somente no servidor.

## Licença

Código sob a [licença MIT](LICENSE). O logo "Powered by Pl@ntNet" pertence ao Pl@ntNet e segue os [termos do serviço](https://my.plantnet.org/terms_of_use). As fotos do catálogo são carregadas de fontes externas e não fazem parte desta licença.

[Desenvolvimento](docs/DEVELOPMENT.md) · [Roadmap](docs/ROADMAP.md) · [Critérios da 1.0](docs/RELEASE_1.0.md) · [Distribuição no GitHub](docs/GITHUB_RELEASE.md) · [Continuidade](docs/HANDOFF.md) · [Regras do repositório](AGENTS.md)
