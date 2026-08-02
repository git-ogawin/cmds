<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260721110000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajoute le prénom aux utilisateurs.';
    }

    public function up(Schema $schema): void
    {
        // La valeur temporaire permet de migrer les éventuels comptes déjà créés.
        $this->addSql("ALTER TABLE `user` ADD prenom VARCHAR(255) DEFAULT NULL AFTER nom");
        $this->addSql("UPDATE `user` SET prenom = 'Non renseigné' WHERE prenom IS NULL");
        $this->addSql('ALTER TABLE `user` MODIFY prenom VARCHAR(255) NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE `user` DROP prenom');
    }
}
