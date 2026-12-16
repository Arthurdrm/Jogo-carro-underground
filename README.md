# Skyline Underground — Edição Brian R34

Jogo 3D de corrida noturna estilo **Need for Speed Underground 2**, 100% local e offline (menos de 1 MB no total).

## Como Jogar

1. No terminal, execute:
   ```bash
   cd "/home/teste/Área de trabalho/projetos/skyline-underground"
   ./jogar.sh
   ```
2. Ou inicie manualmente com Python:
   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1
   ```
   E acesse `http://localhost:8765` no navegador (Chrome ou Firefox).

## Carros Disponíveis

- **Nissan Skyline GT-R R34** *(Edição Brian O'Conner — carro principal já desbloqueado)*
- **Toyota Supra MK4** *(Laranja 2JZ-GTE)*
- **Mitsubishi Eclipse GSX** *(Verde Neon Tuner)*
- **Mazda RX-7 FD3S** *(Rotativo Vermelho)*
- **Dodge Charger R/T 1970** *(V8 Supercharger do Dom)*
- **Honda S2000** *(Roadster Rosa da Suki)*

## Controles

| Tecla | Ação |
| --- | --- |
| `W / A / S / D` ou `Setas` | Acelerar, virar, frear / ré |
| `Espaço` | Freio de mão / Drift |
| `Shift` | Nitro NOS |
| `C` | Alternar câmera (Perseguição / Cinematográfica / Capô) |
| `G` | Abrir / Fechar Garagem |
| `M` | Abrir menu de Corridas e Modo Drift |
| `E` | Iniciar evento próximo ou entrar na Garagem |
| `P` | Iniciar perseguição policial |
| `N` | Próxima música no Rádio |
| `R` | Reposicionar carro na avenida |
| `ESC` | Fechar menus ou cancelar evento |

Também possui suporte automático a controles USB/Bluetooth (Gamepad API).

## Rádio e Músicas MP3 Locais

O jogo vem com 3 trilhas instrumentais sintetizadas 100% offline:
1. **Long Road to Vice (Tributo GTA VI)**
2. **Underground Nights (Tributo NFSU2)**
3. **Midnight R34 Drift (Synthwave)**

Você pode clicar no botão **`+ MP3`** no rádio dentro do jogo para adicionar seus próprios arquivos `.mp3`, `.wav` ou `.ogg` locais diretamente na playlist do carro.
