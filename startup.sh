#!/bin/bash
# DACS2 Project Startup & Verification Script

echo "🔍 DACS2 Sports Facility Booking System - Verification & Startup"
echo "================================================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check directories exist
echo "📁 Checking directory structure..."
if [ -d "backend" ] && [ -d "frontend" ]; then
    echo -e "${GREEN}✅${NC} Backend & Frontend directories found"
else
    echo -e "${RED}❌${NC} Missing directories"
    exit 1
fi

# Check key files exist
echo ""
echo "📄 Checking files..."
files=(
    "backend/server.js"
    "backend/package.json"
    "backend/.env"
    "frontend/package.json"
    "frontend/src/App.jsx"
    "database.sql"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅${NC} $file"
    else
        echo -e "${RED}❌${NC} Missing: $file"
    fi
done

# Check SQL Server connectivity (optional)
echo ""
echo "🗄️  Database Setup Instructions:"
echo "1. Open SQL Server Management Studio"
echo "2. Run: CREATE DATABASE QLSanTap;"
echo "3. Select database QLSanTap"
echo "4. Open database.sql file"
echo "5. Execute full script (F5)"

# Show startup commands
echo ""
echo "🚀 Ready to start? Run these commands in separate terminals:"
echo ""
echo -e "${YELLOW}Terminal 1 - Backend:${NC}"
echo "  cd backend"
echo "  npm install"
echo "  npm run dev"
echo ""
echo -e "${YELLOW}Terminal 2 - Frontend:${NC}"
echo "  cd frontend"
echo "  npm install"
echo "  npm run dev"
echo ""
echo -e "${YELLOW}Then open:${NC}"
echo "  http://localhost:3000"
echo ""
echo -e "${GREEN}✅ Project verification complete!${NC}"
