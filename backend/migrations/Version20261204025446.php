<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261204025446 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE user_assignment_history (id BINARY(16) NOT NULL, roles JSON NOT NULL, magasin_nom VARCHAR(255) DEFAULT NULL, date_debut DATETIME NOT NULL, date_fin DATETIME DEFAULT NULL, motif LONGTEXT DEFAULT NULL, user_id BINARY(16) NOT NULL, magasin_id BINARY(16) DEFAULT NULL, modifie_par_id BINARY(16) DEFAULT NULL, INDEX IDX_E8C0DB49A76ED395 (user_id), INDEX IDX_E8C0DB4920096AE3 (magasin_id), INDEX IDX_E8C0DB49553B2554 (modifie_par_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci`');
        $this->addSql('ALTER TABLE user_assignment_history ADD CONSTRAINT FK_E8C0DB49A76ED395 FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE RESTRICT');
        $this->addSql('ALTER TABLE user_assignment_history ADD CONSTRAINT FK_E8C0DB4920096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE user_assignment_history ADD CONSTRAINT FK_E8C0DB49553B2554 FOREIGN KEY (modifie_par_id) REFERENCES user (id) ON DELETE SET NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE user_assignment_history DROP FOREIGN KEY FK_E8C0DB49A76ED395');
        $this->addSql('ALTER TABLE user_assignment_history DROP FOREIGN KEY FK_E8C0DB4920096AE3');
        $this->addSql('ALTER TABLE user_assignment_history DROP FOREIGN KEY FK_E8C0DB49553B2554');
        $this->addSql('DROP TABLE user_assignment_history');
    }
}
