# Mobius

Site institucional da Mobius, com uma vitrine de motos elétricas em Castanhal, PA. A página apresenta os modelos, as vantagens da mobilidade elétrica e os canais de contato da loja.

## O que o site oferece

- Vitrine com imagens dos modelos e consulta pelo WhatsApp.
- Ofertas e especificações de V8 PRO, FT-03 e X100.
- Galeria interativa e layout adaptado para celulares e computadores.
- Endereço da loja, acesso ao mapa e Instagram.

## Executar localmente

Com Python instalado, abra o terminal na raiz do repositório e execute

```powershell
python -m http.server 8000
```

Acesse http://localhost:8000 no navegador.

## Publicar na Vercel

1. Envie os arquivos deste repositório ao GitHub.
2. Importe o repositório na Vercel.
3. Selecione **Other** em Framework Preset.
4. Deixe o Build Command vazio e configure Output Directory como `.`.
5. Clique em **Deploy**.

O site é estático e não exige instalação de dependências para funcionar.

## Estrutura

```text
index.html    Conteúdo da página e contatos
styles.css    Aparência e adaptação a diferentes telas
script.js     Interações, galeria e animações
public/       Imagens e demais recursos visuais
```

## Atualizar conteúdo

Edite `index.html` para alterar modelos, preços, especificações e contatos. As imagens usadas na vitrine ficam em `public/landing`. Para ajustes visuais, edite `styles.css`.

Após enviar as alterações ao repositório conectado à Vercel, confira a nova publicação no painel da plataforma.
