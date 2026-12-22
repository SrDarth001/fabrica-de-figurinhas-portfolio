# Fábrica de Figurinhas

Demonstração web para criar uma figurinha WebP animada a partir de um GIF ou vídeo. Esta edição de portfólio reaproveita o recorte e a conversão da Fábrica de Figurinhas v0.10 em uma página local.

## Como rodar

Requisitos: Node.js 20 ou mais recente, npm e um navegador com suporte a WebAssembly. A instalação das dependências precisa de internet; o processamento do vídeo roda no navegador.

```sh
npm ci --ignore-scripts
npm start
```

Abra `http://127.0.0.1:4173/`. Escolha um GIF, MP4 ou WebM de até 40 MB, ajuste a posição e o zoom ou desative o recorte. Selecione **Criar figurinha** e baixe o WebP. A saída é quadrada (512 × 512), sem áudio, com até os primeiros 8 segundos. A demo tenta reduzir o tamanho e avisa se o resultado passar de 500 KB. Use apenas arquivos que você tem autorização para usar.

## Como funciona

- `public/`: interface, prévia do recorte e conversão. O arquivo selecionado vai para a memória do conversor, em um worker do navegador; não há rota de upload.
- `scripts/serve.mjs`: servidor Node.js que escuta só no computador local e serve a interface e os arquivos das dependências instaladas.
- `test/`: teste automatizado do servidor; rode `npm test` depois de instalar as dependências.

A edição web não instala no Android, não importa links do X, não cria pastas de figurinhas e não importa direto no WhatsApp. Não inclui APKs, versões antigas, figurinhas de exemplo nem código ou binários de dependências no repositório.

## Dependências e direitos

O `package-lock.json` fixa as versões usadas. O comando `npm ci` baixa cada uma diretamente do registro do npm para uso local:

| Dependência | Versão | Licença declarada pelo pacote |
| --- | --- | --- |
| [@ffmpeg/ffmpeg](https://www.npmjs.com/package/@ffmpeg/ffmpeg) | 0.12.15 | MIT |
| [@ffmpeg/core](https://www.npmjs.com/package/@ffmpeg/core) | 0.12.10 | GPL-2.0-or-later |

As licenças acima são dos componentes de terceiros. A publicação deste repositório de fontes não inclui os pacotes instalados nem uma demo hospedada. Antes de distribuir uma compilação, um APK ou uma demo que sirva o motor FFmpeg/WebAssembly, confira os termos de todos os componentes e forneça os avisos de licença e o código-fonte correspondente conforme aplicável. Consulte as [orientações oficiais do FFmpeg](https://ffmpeg.org/legal.html).
