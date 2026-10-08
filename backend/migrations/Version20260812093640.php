<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260812093640 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE password_reset_token DROP FOREIGN KEY `FK_6B7BA4B6A76ED395`');
        $this->addSql('ALTER TABLE password_reset_token CHANGE token_hash token_hash VARCHAR(64) NOT NULL, CHANGE utilise utilise TINYINT DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE password_reset_token ADD CONSTRAINT FK_6B7BA4B6A76ED395 FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE');
        $this->addSql('CREATE INDEX idx_password_reset_expires_at ON password_reset_token (expires_at)');
        $this->addSql('ALTER TABLE password_reset_token RENAME INDEX idx_6b7ba4b6a76ed395 TO idx_password_reset_user');
        $this->addSql('ALTER TABLE user CHANGE actif actif TINYINT DEFAULT 1 NOT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE password_reset_token DROP FOREIGN KEY FK_6B7BA4B6A76ED395');
        $this->addSql('DROP INDEX idx_password_reset_expires_at ON password_reset_token');
        $this->addSql('ALTER TABLE password_reset_token CHANGE token_hash token_hash VARCHAR(255) NOT NULL, CHANGE utilise utilise TINYINT NOT NULL');
        $this->addSql('ALTER TABLE password_reset_token ADD CONSTRAINT `FK_6B7BA4B6A76ED395` FOREIGN KEY (user_id) REFERENCES user (id) ON UPDATE NO ACTION ON DELETE NO ACTION');
        $this->addSql('ALTER TABLE password_reset_token RENAME INDEX idx_password_reset_user TO IDX_6B7BA4B6A76ED395');
        $this->addSql('ALTER TABLE user CHANGE actif actif TINYINT NOT NULL');
    }
}
