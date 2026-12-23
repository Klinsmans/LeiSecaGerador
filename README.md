# Lei Seca no Bolso (PWA)

Web App mobile-first (PWA) em **HTML, CSS e JavaScript puro** (zero dependências externas) para estudo ativo de lei seca no celular usando apenas uma mão.

## Estrutura do Projeto

```text
.
├── index.html          # Interface principal (Tela Inicial + Tela de Leitura)
├── styles.css          # Design system mobile-first, modo escuro nativo e zona do polegar
├── app.js              # Carregador JSON, Modo Lacuna, Tiro Rápido e persistência
├── manifest.json       # Manifesto PWA para instalação na tela inicial do celular
├── service-worker.js   # Cache offline do App Shell e dos JSONs em /dados
├── icons/              # Ícones PWA (SVG, 192x192 e 512x512)
└── dados/
    ├── indice.json     # Índice de matérias disponíveis
    ├── cpp.json        # Exemplo: Código de Processo Penal (3 artigos reais)
    └── leis_sp.json    # Exemplo: Estatuto dos Funcionários Públicos de SP (3 artigos reais)
```

## Como Adicionar Novas Matérias

1. Crie um novo arquivo JSON dentro da pasta [`dados/`](./dados) (ex: `dados/cpc.json` ou `dados/penal.json`) seguindo o formato:

```json
{
  "materia": "Código de Processo Civil",
  "sigla": "CPC",
  "artigos": [
    {
      "id": "CPC-219",
      "numero": "Art. 219",
      "assunto": "Contagem de prazos em dias úteis",
      "texto": "Art. 219. Na contagem de prazo em dias, estabelecido por lei ou pelo juiz, computar-se-ão somente os dias úteis.",
      "comentario": "No processo civil, apenas os prazos processuais contados em dias são computados em dias úteis.",
      "pegadinha": "Afirmar que prazos em meses ou anos, ou prazos de direito material, também são contados em dias úteis."
    }
  ]
}
```

2. Adicione o nome do arquivo em [`dados/indice.json`](./dados/indice.json):

```json
{
  "arquivos": [
    "cpp.json",
    "leis_sp.json",
    "cpc.json"
  ]
}
```

## Como Executar Localmente

Por utilizar `fetch()` para carregar `dados/indice.json` e `service-worker.js` para cache offline, sirva a pasta com qualquer servidor HTTP estático:

```bash
python3 -m http.server 8080
```
