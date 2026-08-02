# Cmds — Environnement de développement

Application de gestion pour l'entreprise de vente de produits congelés en gros (magasins, stock, ventes, transport).

Stack : **Symfony** (API backend) + **React** (frontend) + **MySQL**, le tout orchestré avec **Docker**.

## Prérequis sur ta machine

- Docker + Docker Compose (`docker compose version` pour vérifier)
- PHP + Composer installés en local (uniquement pour lancer `setup.sh` une première fois)
- Node + npm installés en local (idem)

Ces outils locaux ne servent qu'à générer les projets Symfony/React au démarrage — une fois créés, tout tourne dans Docker.

## Installation, étape par étape

```bash
# 1. Place ce dossier dans ~/Projects/Web/Cmds (déjà fait si tu as tout extrait au bon endroit)
cd ~/Projects/Web/Cmds

# 2. Copie le fichier d'environnement et adapte les valeurs si besoin
cp .env.example .env

# 3. Lance le script de bootstrap (crée backend/ avec Symfony et frontend/ avec React)
chmod +x setup.sh
./setup.sh

# 4. Configure la connexion à la base de données de Symfony
#    Ouvre backend/.env et remplace la ligne DATABASE_URL par :
#    DATABASE_URL="mysql://cmds_user:change_moi_password@database:3306/cmds_db?serverVersion=8.0.32&charset=utf8mb4"
#    (le host est "database", pas "localhost" ou "127.0.0.1" : c'est le nom du service Docker)

# 5. Démarre tous les conteneurs
docker compose up -d --build

# 6. Crée les tables une fois tes entités écrites
docker compose exec php php bin/console doctrine:database:create
docker compose exec php php bin/console make:migration
docker compose exec php php bin/console doctrine:migrations:migrate
```

## Accès une fois lancé

| Service | URL |
|---|---|
| API Symfony | http://localhost:8000 |
| React (Vite) | http://localhost:5173 |
| Adminer (GUI base de données) | http://localhost:8080 |
| MySQL (accès direct, ex. DBeaver) | localhost:3306 |

Sur Adminer : système = MySQL, serveur = `database`, utilisateur/mot de passe/base = ceux de ton `.env`.

## Structure du projet

```
Cmds/
├── backend/            # API Symfony (généré par setup.sh)
├── frontend/           # App React (généré par setup.sh)
├── docker/
│   ├── php/Dockerfile
│   └── nginx/default.conf
├── docker-compose.yml
├── .env                # tes vraies valeurs (jamais commité)
├── .env.example        # modèle sans secrets
├── setup.sh
└── README.md
```

## Créer une entité avec un id UUID (v7)

Conformément au cahier des charges, chaque entité utilise un UUID plutôt qu'un entier auto-incrémenté. On utilise `Uuid::v7()` (UUID temporel) plutôt que `v4()` aléatoire : il s'insère de façon quasi-séquentielle dans l'index MySQL, ce qui évite la fragmentation que provoquerait un UUID totalement aléatoire.

```php
// backend/src/Entity/Magasin.php
namespace App\Entity;

use App\Repository\MagasinRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: MagasinRepository::class)]
class Magasin
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\Column(length: 255)]
    private string $nom;

    public function __construct()
    {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    // ... reste des getters/setters
}
```

Tu peux générer le squelette d'une entité avec `docker compose exec php php bin/console make:entity`, puis remplacer manuellement le type de l'id par ce bloc (le générateur Symfony propose un entier par défaut).

## Commandes utiles au quotidien

```bash
# Logs
docker compose logs -f php
docker compose logs -f frontend

# Entrer dans un conteneur
docker compose exec php bash
docker compose exec frontend sh

# Composer / Symfony console
docker compose exec php composer require <paquet>
docker compose exec php php bin/console make:entity
docker compose exec php php bin/console make:migration
docker compose exec php php bin/console doctrine:migrations:migrate

# npm côté frontend (si besoin en dehors du démarrage auto)
docker compose exec frontend npm install <paquet>

# Tout arrêter / relancer
docker compose down
docker compose up -d
```

## Utilisateurs et connexion

La connexion de l’API utilise l’adresse e-mail et un mot de passe haché. Crée le premier compte avec la commande suivante ; le mot de passe est demandé de façon masquée :

```bash
docker compose exec php php bin/console app:user:create admin@example.com "Amina" "Administrateur" --role=ROLE_ADMIN
```

Rôles disponibles : `ROLE_ADMIN`, `ROLE_GERANT`, `ROLE_CAISSIER`, `ROLE_VENDEUR`, `ROLE_CHAUFFEUR` et `ROLE_COMPTABLE`. Sans `--role`, le compte possède uniquement `ROLE_USER`.

Pour se connecter, envoie une requête `POST` à `http://localhost:8000/api/login` avec le JSON suivant :

```json
{
  "email": "admin@example.com",
  "password": "un-mot-de-passe-d-au-moins-12-caracteres"
}
```

La réponse contient un jeton JWT valable une heure. Envoie-le ensuite dans l’en-tête `Authorization: Bearer <token>` pour accéder aux routes sous `/api`, par exemple `GET /api/me`. La route `/api/login` est la seule route API accessible sans authentification.

## Prochaines étapes suggérées

1. Créer les contrôleurs et écrans de gestion des magasins, produits et stocks (J2-3 du cahier des charges).
2. Ajouter les contrôleurs de gestion des utilisateurs, avec affectation à un magasin ou à un véhicule pour les chauffeurs.
3. Optionnel : `composer require api-platform/core` si tu veux exposer une API REST/GraphQL générée automatiquement à partir des entités.

Pour la suite fonctionnelle (ventes gros/détail, transferts, transport…), reporte-toi au cahier des charges et à la feuille de route déjà préparés.
