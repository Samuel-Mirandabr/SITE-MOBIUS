# Mobius

Landing page responsiva de motos elétricas.

## Executar

Dentro da pasta `SITE`, execute

```powershell
python -m http.server 8000
```

Abra http://localhost:8000.

## Página inicial

A página usa as imagens de destaque em `public/landing/destaque-*.avif` (com
reserva em `.webp`). O carrossel utiliza as fotos do designer no mesmo formato e
oferece controles para pausar e trocar a imagem. As animações respeitam a
preferência de movimento reduzido do sistema.

Os arquivos antigos do visualizador 3D permanecem no projeto como material de
origem. A página inicial deixou de carregá-los.

## Atualizar as imagens

O script `prepare-landing.py` recria os arquivos de `public/landing` a partir da
pasta `DESIGNER`. Execute na raiz do projeto com Python e Pillow instalados

```powershell
python SITE/prepare-landing.py
```

Depois de rodar os scripts `prepare-*.py`, execute o otimizador para gerar as
versões finais exibidas no site: AVIF (mais leve, usado pelos navegadores atuais)
e WebP otimizado (reserva para navegadores antigos), redimensionados para telas
retina.

```powershell
python SITE/optimize-images.py
```
