#!/bin/bash

# ============================================================
# InterviewIQ Elite - Master Startup Script
# ============================================================
# Usage: ./start.sh
# Requirements: Node.js 18+, Python 3.10+, npm, pip
# Set ANTHROPIC_API_KEY before running!
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

echo -e "${BOLD}${BLUE}"
echo "  ___       _                  _               ___ ___  "
echo " |_ _|_ __ | |_ ___ _ ____   __(_) _____      |_ _/ _ \ "
echo "  | || '_ \| __/ _ \ '__\ \ / /| |/ _ \ \ /\ / /| | | |"
echo "  | || | | | ||  __/ |   \ V / | |  __/\ V  V / | |_| |"
echo " |___|_| |_|\__\___|_|    \_/  |_|\___| \_/\_/   \__\_\\"
echo -e "${NC}"
echo -e "${GREEN}  Elite AI Interview Platform${NC}"
echo ""

# Check ANTHROPIC_API_KEY
if [ -z "$ANTHROPIC_API_KEY" ] && ! grep -q "ANTHROPIC_API_KEY=sk-" ai-service/.env 2>/dev/null; then
    echo -e "${YELLOW}⚠️  ANTHROPIC_API_KEY not set!${NC}"
    echo ""
    echo -e "  Please set it with: ${BOLD}export ANTHROPIC_API_KEY=sk-ant-your-key-here${NC}"
    echo -e "  Or add it to: ${BOLD}ai-service/.env${NC}"
    echo ""
    read -p "  Enter your Anthropic API key (or press Enter to skip): " API_KEY
    if [ -n "$API_KEY" ]; then
        export ANTHROPIC_API_KEY="$API_KEY"
        echo "ANTHROPIC_API_KEY=$API_KEY" >> ai-service/.env
        echo -e "${GREEN}  ✅ API key saved${NC}"
    else
        echo -e "${RED}  ❌ Without API key, AI features won't work${NC}"
    fi
fi

echo -e "${BLUE}📦 Installing dependencies...${NC}"

# Install server deps
echo -e "  → Node.js server..."
cd server
npm install --silent 2>&1 | tail -1
cd ..

# Install AI service deps
echo -e "  → Python AI service..."
cd ai-service
pip install -r requirements.txt --break-system-packages -q 2>&1 | tail -1
cd ..

# Install client deps
echo -e "  → React client..."
cd client
npm install --silent 2>&1 | tail -1
cd ..

echo ""
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""
echo -e "${BLUE}🚀 Starting services...${NC}"
echo ""

# Start AI Service
echo -e "  → Starting AI Service (port 8000)..."
cd ai-service
if [ -n "$ANTHROPIC_API_KEY" ]; then
    ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" uvicorn main:app --port 8000 --host 0.0.0.0 &
else
    uvicorn main:app --port 8000 --host 0.0.0.0 &
fi
AI_PID=$!
cd ..
sleep 2

# Start Backend
echo -e "  → Starting Backend Server (port 5000)..."
cd server
node server.js &
SERVER_PID=$!
cd ..
sleep 1

# Start Frontend
echo -e "  → Starting React Client (port 5173)..."
cd client
npm run dev &
CLIENT_PID=$!
cd ..
sleep 2

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║       🎉 InterviewIQ Elite is Running!        ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║  🌐 Frontend:   http://localhost:5173         ║${NC}"
echo -e "${GREEN}║  ⚙️  Backend:    http://localhost:5000         ║${NC}"
echo -e "${GREEN}║  🤖 AI Service: http://localhost:8000         ║${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║  👤 Demo Login:                              ║${NC}"
echo -e "${GREEN}║     Email:    demo@interviewiq.ai            ║${NC}"
echo -e "${GREEN}║     Password: demo123                        ║${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  Press ${RED}Ctrl+C${NC} to stop all services"
echo ""

# Cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping services...${NC}"
    kill $AI_PID $SERVER_PID $CLIENT_PID 2>/dev/null
    echo -e "${GREEN}All services stopped${NC}"
    exit 0
}
trap cleanup SIGINT SIGTERM

wait
