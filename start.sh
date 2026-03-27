#!/bin/bash

# MergeMind AI - Quick Start Script for macOS/Linux

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║      MergeMind AI - System Startup         ║"
echo "║ Predict & resolve Git merge conflicts     ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install Python 3.10+ from python.org"
    exit 1
fi
echo "✓ Python found: "
python3 --version

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+ from nodejs.org"
    exit 1
fi
echo "✓ Node.js found: "
node --version

# Check if Git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Git not found. Please install Git from git-scm.com"
    exit 1
fi
echo "✓ Git found: "
git --version

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║      Installing Dependencies              ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Backend dependencies
echo "[1/2] Installing backend dependencies..."
cd "$SCRIPT_DIR/backend" || exit 1
pip3 install -q -r requirements.txt || {
    echo "❌ Failed to install Python dependencies"
    exit 1
}
echo "✓ Backend dependencies installed"

# Frontend dependencies
echo "[2/2] Installing frontend dependencies..."
cd "$SCRIPT_DIR/frontend" || exit 1
npm install >/dev/null 2>&1 || {
    echo "❌ Failed to install npm dependencies"
    exit 1
}
echo "✓ Frontend dependencies installed"

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║      Starting MergeMind AI                ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Shutting down MergeMind AI..."
    kill 0
}
trap cleanup EXIT

# Start backend
echo "Starting backend server on port 8000..."
cd "$SCRIPT_DIR/backend" || exit 1
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
sleep 2

# Start frontend
echo "Starting frontend server on port 5173..."
cd "$SCRIPT_DIR/frontend" || exit 1
npx vite --port 5173 &
FRONTEND_PID=$!
sleep 2

echo ""
echo "✓ System started successfully!"
echo ""
echo "📍 Access the application:"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "💡 Tips:"
echo "   - Press Ctrl+C to stop all services"
echo "   - Backend has auto-reload enabled for development"
echo "   - Check browser console and server logs for errors"
echo ""
echo "Press Ctrl+C to exit."

# Wait for all background processes
wait
