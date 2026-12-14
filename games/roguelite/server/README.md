# Serveur de coopération — NÉANT//PROTOCOLE

La coopération se joue **d'un joueur à l'autre** (WebRTC). Ce petit serveur ne sert qu'à se retrouver :

- **Partie privée** : l'hôte reçoit un code court (`K7F-3QX`) que ses amis tapent dans le menu Coopération.
- **Partie rapide** : on rejoint un salon public de la même zone et de niveau proche (écart ≤ 60 %) ;
  s'il n'y en a pas, on devient l'hôte d'un salon public que les suivants rejoindront.
- **Signalisation** : les codes de connexion WebRTC du jeu passent par le serveur au lieu d'être copiés à la main.
- **Relais de secours** : si la connexion directe n'aboutit pas en 12 s (certains réseaux 4G/5G, box
  restrictives), les messages de jeu passent par le serveur, entre l'hôte et ses invités uniquement.

Rien n'est stocké : salons en mémoire, effacés quand l'hôte part (au plus 3 h). Ni compte, ni pseudo.
Si le serveur est injoignable, le jeu propose toujours les **codes manuels** (sans serveur).

```
Navigateurs ──wss──▶ Tailscale Funnel (/neant) ──▶ VM : Node 127.0.0.1:8788 (service neant-coop)
      └───────────── WebRTC direct (ou relais par le serveur) ─────────────┘
```

## Protections

- En-tête `Origin` : seul le site du jeu (`ALLOWED_ORIGINS`, GitHub Pages par défaut) peut se connecter.
- Messages de 96 Kio au plus, 200 messages/s par connexion (rafale 400), 12 connexions par adresse, 2 000 en tout.
- Codes de 6 caractères (31 symboles, sans 0/O/1/I/L), 8 essais ratés par minute au plus.
- Un invité ne peut écrire qu'à son hôte (jamais à un autre invité) ; salon verrouillé dès le lancement de la run.
- Connexions mortes coupées au bout de 30 à 60 s (ping) ; service systemd confiné, en lecture seule, 200 Mo max.

## En local

```bash
npm install
npm test                                              # 6 tests (node --test)
ALLOWED_ORIGINS=http://localhost:8080 npm start       # ws://localhost:8788
```

Puis ouvrir le jeu avec `?coop=ws://localhost:8788` (`?coop=off` coupe le serveur, `&coopforce=relay`
force le relais de secours pour le tester).

## Déploiement dans la VM de Choix Film

La VM (Debian 13, Node.js, nftables, Tailscale) est celle de Choix Film : rien à ouvrir de plus, le
pare-feu et l'isolation restent les mêmes. Le service tourne à côté, sous son propre compte, sur le port 8788.

1. Depuis le PC de développement (PowerShell, dans `games/roguelite/server`), avec les mêmes adresses
   que pour Choix Film :

   ```powershell
   .\deploy\deploy-vm.ps1 -Jump <utilisateur>@<hôte> -Vm deploy@<ip de la VM>
   ```

   Compile, lance les tests, envoie le serveur et installe le service `neant-coop`.

2. Une seule fois, dans la VM, ouvrir l'accès public sur le chemin `/neant` (Choix Film garde `/`) :

   ```bash
   sudo tailscale funnel --bg --set-path /neant http://127.0.0.1:8788
   tailscale funnel status
   curl https://<nom>.<tailnet>.ts.net/neant/health
   ```

3. L'adresse du serveur est dans le jeu : `COOP_SERVER_DEFAULT` (`src/core/matchServer.ts`).

Dépannage : `systemctl status neant-coop`, `journalctl -u neant-coop -n 50`,
`curl http://127.0.0.1:8788/health`. Couper l'accès public : `sudo tailscale funnel --set-path /neant off`.
