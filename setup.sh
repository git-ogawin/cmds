#!/bin/bash
set -e

echo "=== Setup du projet Cmds ==="

# --- Backend Symfony ---
if [ ! -d "backend" ]; then
  echo "-> Creation du projet Symfony (backend/)..."
  composer create-project symfony/skeleton backend

  cd backend
  composer require symfony/orm-pack symfony/uid symfony/security-bundle
  composer require --dev symfony/maker-bundle symfony/orm-fixtures-bundle
  cd ..
else
  echo "-> backend/ existe deja, on saute cette etape"
fi

# --- Frontend React ---
if [ ! -d "frontend" ]; then
  echo "-> Creation du projet React (frontend/)..."
  npm create vite@latest frontend -- --template react

  cd frontend
  npm install
  cd ..
else
  echo "-> frontend/ existe deja, on saute cette etape"
fi

echo ""
echo "=== Termine ==="
echo "Prochaines etapes :"
echo "1. cp .env.example .env   (puis adapte les valeurs si besoin)"
echo "2. Edite backend/.env : DATABASE_URL doit pointer vers le service 'database' (voir README.md)"
echo "3. docker compose up -d --build"
